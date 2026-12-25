/* War Table – 3D table and rules engine (Middle-earth SBG, 2024 rules) */
{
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
let seed = 7; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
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
      const hh = kind === 'ruin' ? h * (.72 + .28 * Math.sin(j * .9 + i * 2)) * (.82 + .18 * rnd()) : h * (.85 + .3 * rnd());
      const cx = long ? x0 + seg * (j + .5) : (x0 + x1) / 2, cz = long ? (z0 + z1) / 2 : z0 + seg * (j + .5);
      // the blocks overlap a little: a hairline crack between two of them must not let a sight line through
      const m = part(new THREE.BoxGeometry(long ? seg * 1.06 : thick * 1.1, hh, long ? thick * 1.1 : seg * 1.06), look === 'hedge' ? M(th.bush, { flatShading: true, roughness: 1 }) : look === 'barricade' ? M(j % 2 ? 0x7a5a3a : 0x6a4c30, { flatShading: true, roughness: 1 }) : stoneMat, cx, heightAt(cx, cz) + hh / 2 - .05, cz);
      m.rotation.y = (rnd() - .5) * .06; tAdd(m); addLos(m, look || kind, pid);
      if (look === 'barricade') { const s = part(new THREE.CylinderGeometry(.035, .06, h * 1.5, 5), M(0x6b4a2e, { roughness: 1 }), cx, heightAt(cx, cz) + h * .55, cz); s.rotation.set(long ? (j % 2 ? .6 : -.6) : 0, 0, long ? 0 : (j % 2 ? .6 : -.6)); tAdd(s); }
      if (look === 'hedge') for (let k = 0; k < 5; k++) { const s = part(new THREE.IcosahedronGeometry(.17 + rnd() * .12, 0), M(k % 2 ? th.bush : th.moss, { flatShading: true, roughness: 1 }), cx + (rnd() - .5) * seg, heightAt(cx, cz) + h * (.25 + rnd() * .65), cz + (rnd() < .5 ? -1 : 1) * .14); s.rotation.set(rnd() * 3, rnd() * 3, 0); tAdd(s); }
      if (kind === 'ruin' && rnd() < .35) tAdd(part(new THREE.BoxGeometry(seg * .9, .06, thick * 1.2), M(th.moss, { roughness: 1 }), cx, heightAt(cx, cz) + hh - .02, cz));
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
      const alongX = rnd() < w / (w + d), sg = rnd() < .5 ? -1 : 1, a = (rnd() - .5) * .92, s = .1 + rnd() * .16;
      const b = part(new THREE.DodecahedronGeometry(s), stoneMat, alongX ? cx + a * w : cx + sg * w / 2, y + .1 + rnd() * (h - .25), alongX ? cz + sg * d / 2 : cz + a * d);
      b.rotation.set(rnd() * 3, rnd() * 3, 0); tAdd(b);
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
      const tr = part(new THREE.CylinderGeometry(.1, .28, 2.6, 7), tm, x, y + 1.3, z); tr.rotation.z = (rnd() - .5) * .2; tAdd(tr); addLos(tr, 'tree', pid);
      for (let k = 0; k < 4; k++) { const a = k * 1.7 + rnd(), L = .9 + rnd() * .7, b = part(new THREE.CylinderGeometry(.04, .09, L, 5), tm, x + Math.cos(a) * L * .35, y + 1.5 + k * .3, z + Math.sin(a) * L * .35);
        b.rotation.set(Math.sin(a) * .9, 0, -Math.cos(a) * .9); tAdd(b); addLos(b, 'tree', pid); }
      done(); return;
    }
    const tr = part(new THREE.CylinderGeometry(.16, .3, 2.1, 8), M(th.trunk, { roughness: 1 }), x, y + 1.05, z); tAdd(tr); addLos(tr, 'tree', pid);
    if (kind === 0 || kind === 3) [[1.5, 1.5, 1.6], [1.15, 1.35, 2.4], [.78, 1.15, 3.1], [.42, .8, 3.7]].forEach(([r, h, yy], k) => {
      const c = part(new THREE.ConeGeometry(r, h * 1.3, 9), M(th.leaves[0][(i + k) % 3], { flatShading: true, roughness: .9 }), x, y + yy + .3, z); c.rotation.y = rnd() * 3; tAdd(c); addLos(c, 'tree', pid);
      if (kind === 3) { const s = part(new THREE.ConeGeometry(r * .78, h * .55, 9), M(0xeef2f6, { flatShading: true, roughness: .8 }), x, y + yy + .3 + h * .42, z); s.rotation.y = c.rotation.y; tAdd(s); }
    });
    else for (let k = 0; k < 5; k++) { const r = .7 + rnd() * .5, a = k * 1.3; const b = part(new THREE.IcosahedronGeometry(r, 1), M(th.leaves[1][k % 3], { flatShading: true, roughness: .9 }), x + Math.cos(a) * .6, y + 2.3 + rnd() * .9, z + Math.sin(a) * .6); tAdd(b); addLos(b, 'tree', pid); }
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
    dd.position.set(p[0], p[1], p[2]); dd.rotation.set((rnd() - .5) * (p[4] || 0), rnd() * 3, (rnd() - .5) * (p[4] || 0)); dd.scale.set(p[3], p[3] * (p[5] || 1), p[3]); dd.updateMatrix(); im.setMatrixAt(n++, dd.matrix); }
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
  for (const d of th.debris || []) for (let i = 0; i < d.n; i++) { const a = rnd() * 6.28, x = d.x + Math.cos(a) * (d.rx[0] + rnd() * (d.rx[1] - d.rx[0])), z = d.z + Math.sin(a) * (d.rz[0] + rnd() * (d.rz[1] - d.rz[0])), s = .12 + rnd() * .22;
    if (terrainBlock(x, z, .1)) continue; const r = part(new THREE.DodecahedronGeometry(s), stoneMat, x, heightAt(x, z) + s * .4, z); r.rotation.set(rnd() * 3, rnd() * 3, 0); tAdd(r); }
  treeMeshes(th);
  ROCKS.forEach(([x, z, r, tall], i) => { const k = part(new THREE.DodecahedronGeometry(r, 1), stoneMat, x, heightAt(x, z) + r * .4 * (tall ? tall / .72 : 1), z); k.scale.set(1, tall || .72, 1); k.rotation.y = rnd() * 3; tAdd(k); addLos(k, 'rock', 'r' + i);
    if (th.snowCaps && r > 1.2) { const s = part(new THREE.DodecahedronGeometry(r * .72, 1), M(0xeef2f6, { roughness: .8 }), x, k.position.y + r * (tall || .72) * .78, z); s.scale.set(1, .4, 1); s.rotation.y = k.rotation.y; tAdd(s); } });
  // water and marsh: a dark glossy skin over the pools, reeds round the edges
  for (const a of AREAS) {
    if (a.kind !== 'water' && a.kind !== 'marsh') continue;
    const m = new THREE.Mesh(new THREE.CircleGeometry(a.r * .92, 28), M(a.kind === 'water' ? th.water || 0x2c5a6e : th.marsh || 0x1f2a22, { roughness: .12, metalness: .1, transparent: true, opacity: a.kind === 'water' ? .55 : .7, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(a.x, heightAt(a.x, a.z) + .03, a.z); m.receiveShadow = true; m.renderOrder = 1; tAdd(m);
  }
  const wet = AREAS.filter(a => a.kind === 'water' || a.kind === 'marsh');
  if (wet.length) scatter(wet.length * 40, new THREE.ConeGeometry(.035, .7, 3), M(th.reeds || 0x6b8a3a, { flatShading: true }), () => {
    const a = wet[Math.floor(rnd() * wet.length)], ang = rnd() * 6.28, d = a.r * (.55 + rnd() * .5), x = a.x + Math.cos(ang) * d, z = a.z + Math.sin(ang) * d;
    return Math.abs(x) > 23.6 || Math.abs(z) > 23.6 || terrainBlock(x, z, .1, 1) ? null : [x, heightAt(x, z) + .3, z, .7 + rnd() * .7, .4]; });
  if (th.wisps) wet.filter((a, i) => i % 2 === 0).forEach(a => { const w = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), M(0xd6f2c8, { emissive: 0x9fe8a0, emissiveIntensity: 1.6 })); w.position.set(a.x + (rnd() - .5) * a.r, heightAt(a.x, a.z) + .5 + rnd() * .4, a.z + (rnd() - .5) * a.r); tAdd(w); });
  const rub = AREAS.filter(a => a.kind === 'rubble');
  if (rub.length) scatter(rub.length * 34, new THREE.DodecahedronGeometry(.2, 0), stoneMat, () => {
    const a = rub[Math.floor(rnd() * rub.length)], ang = rnd() * 6.28, d = a.r * Math.sqrt(rnd()) * .95, x = a.x + Math.cos(ang) * d, z = a.z + Math.sin(ang) * d;
    return terrainBlock(x, z, .1, 1) ? null : [x, heightAt(x, z) + .05, z, .5 + rnd() * 1.1, 3, .6]; }, 1);
  const bare = th.bare || [];
  scatter(th.grassN, new THREE.ConeGeometry(.05, .26, 3), M(th.grass, { flatShading: true }), () => {
    const x = (rnd() - .5) * (BOARD - 1), z = (rnd() - .5) * (BOARD - 1), a = areaAt(x, z);
    if (bare.some(b => Math.hypot((x - b.x) / b.rx, (z - b.z) / b.rz) < 1) || terrainBlock(x, z, .2, 1) || (a && a.kind !== 'wood')) return null;
    return [x, heightAt(x, z) + .1, z, .6 + rnd() * .9, .5]; });
  const woods = AREAS.filter(a => a.kind === 'wood');
  if (woods.length) scatter(woods.reduce((s, a) => s + Math.round(a.r * 13.5), 0), new THREE.IcosahedronGeometry(.32, 0), M(th.bush, { flatShading: true }), () => {
    const a = woods[Math.floor(rnd() * woods.length)], ang = rnd() * 6.28, d = a.r * (.6 + rnd() * .5), x = a.x + Math.cos(ang) * d, z = a.z + Math.sin(ang) * d;
    return terrainBlock(x, z, .3, 1) || Math.abs(x) > 23 || Math.abs(z) > 23 ? null : [x, heightAt(x, z) + .15, z, .6 + rnd() * .8, 0, .7]; }, 1);
  terrG.updateMatrixWorld(true);   // sight lines are traced against these meshes, also before the table is drawn again
}
/* choose the battlefield: fills the terrain arrays and rebuilds the table */
function setMap(key) {
  const mp = (window.MAPS || {})[key] || window.MAPS.classic;
  if (MAP === mp) return;
  MAP = mp;
  const fill = (arr, src) => { arr.length = 0; for (const s of src || []) arr.push(Array.isArray(s) ? s.slice() : Object.assign({}, s)); };
  fill(HILLS, mp.hills); fill(WALLS, mp.walls); fill(LOWWALLS, mp.lowWalls); fill(AREAS, mp.areas); fill(TREES, mp.trees); fill(ROCKS, mp.rocks); fill(LEDGES, mp.ledges); fill(DOORS, mp.doors);
  bucketAreas(); gridCache = null;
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

/* ================= State ================= */
let G = null;
let sel = null, hov = null, tool = null, meas = { a: null, b: null }, busy = false, undo = [];
let NET = null, actor = null, rsel = null, askOwner = 'any', netOverShown = false;
let logHist = [], rollHist = [];
const rgroup = new Set();
const objs = {}, hitMeshes = [];
/* A model whose options change its profile (a Dragon's Fly, Tough Hide, Wyrm Magic...) reads a merged copy of its unit */
const UXC = new Map();
function unitWith(uid, ids) {
  const key = uid + ':' + ids.join(','); if (UXC.has(key)) return UXC.get(key);
  const b = UNITS[uid], u = Object.assign({}, b, { stats: b.stats.slice(), flags: Object.assign({}, b.flags), rules: b.rules.slice(), powers: b.powers ? b.powers.slice() : null });
  for (const id of ids) {
    const up = (b.opts.find(o => o.id === id) || {}).up; if (!up) continue;
    if (up.flags) Object.assign(u.flags, up.flags);
    if (up.rules) for (const r of up.rules) if (!u.rules.includes(r)) u.rules.push(r);
    if (up.powers) u.powers = (u.powers || []).concat(up.powers);
    if (up.mv) u.stats[0] = up.mv; if (up.d) u.stats[4] = up.d; if (up.w) u.stats[6] = up.w;
    // a whole new profile (the Mahud Beastmaster Chieftain in place of the Haradrim Commander, Twin Blades)
    if (up.stats) u.stats = up.stats.slice(); for (const k of ['name', 'mwf', 'look', 'gear', 'melee']) if (up[k]) u[k] = up[k]; if (up.spear === 0) u.spear = 0;
  }
  UXC.set(key, u); return u;
}
const U = m => m.ux && m.ux.length ? unitWith(m.uid, m.ux) : UNITS[m.uid];
window.WT_U = U;   // the upgraded profile of a model, for the figures (models.js)
const alive = s => G.models.filter(m => m.alive && (!s || m.side === s));
/* models still in the fight, counting the Watcher waiting below */
const standing = s => G.models.filter(m => armySide(m) === s && !m.engine && (m.alive || m.reserve)).length;
const isDM = s => G && G.sides && G.sides[s] && G.sides[s].key === 'DM';
/* Drums in the Deep (army bonus): declared once per game at the start of a Move Phase, it lasts until that turn's End Phase */
/* The Army of Gundabad: The Horn of Gorgoroth (this turn) and the banner raised on the signal tower (until the End Phase) */
const gundabadHorn = s => !!(G.sides[s] && G.sides[s].key === 'GUN' && G.sides[s].hornG === G.turn);
const raisedBanner = (s, k) => !!(G.sides[s] && G.sides[s].key === 'GUN' && G.sides[s].raised && G.sides[s].raised.turn === G.turn && G.sides[s].raised.k === k && G.phase !== 'end');
const drumsDeep = s => isDM(s) && G.sides[s].drumsDeep === G.turn;
const balrogOf = s => G.models.find(m => m.side === s && flag(m, 'goblinMastery'));
const mGoblin = m => kwHas(m, 'Moria Goblin');
const cdist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const edge = (a, b) => cdist(a, b) - a.r - b.r;
const touching = (a, b) => a.on == null && b.on == null && !a.engine && !b.engine && !kin(a, b) && !atPeace(a, b) && ((edge(a, b) <= .06 && sameLevel(a, b)) || linked(a, b));   // nor is a Siege Engine (it is never Engaged)   // a model riding a War Beast is never in base contact
/* A Traitor Within (Gríma): while m.traitor is set the enemy treats him as a friend and he ignores them in turn. kin: such a pair */
const kin = (a, b) => a.side !== b.side && !!(a.traitor || b.traitor);
/* Broken Mind (Denethor): for one turn the opponent controls him. m.mad is that opponent. While he acts for the enemy m.side changes and m.lent
   holds the army he belongs to. armySide says whose army a model counts for: casualties, army rules and "friendly" for his own army. */
const armySide = m => m.lent || m.side;
const ownFriend = (side, m) => !!m.lent && m.lent === side;   // to his own army he is still a friend, though the enemy moves him
/* he does not fight the friends he happens to touch: only once he has Charged is he Engaged with them */
const atPeace = (a, b) => a.side !== b.side && !!((a.lent === b.side && !a.st.charged) || (b.lent === a.side && !b.st.charged));
const foesOf = side => alive(other(side)).filter(o => !o.traitor && !ownFriend(side, o));   // the enemies an army may pick a fight with
function unmask(m, why) {
  if (!m || !m.traitor) return;
  m.traitor = 0; G.ver++;
  log(`${nm(m)} ${why}: the enemy no longer treats him as a friend.`, m.side); flash(`${nm(m)} is unmasked!`);
}
const sameLevel = (a, b) => !LEDGES.length || Math.abs(levelAt(a.x, a.z) - levelAt(b.x, b.z)) < .3;
/* Defended positions: an attacker who charged over a Barrier (or up at a ledge) counts as being in base contact with the defender.
   G.links holds { a: attacker, d: defender, ax, az, dx, dz } and a link lasts for as long as both stand where they stood;
   with door: 1 he stands in a Doorway: the two touch as usual, and the link says from which side he was charged. */
const linkOn = L => { const a = G.models[L.a], d = G.models[L.d]; return a.alive && d.alive && a.x === L.ax && a.z === L.az && d.x === L.dx && d.z === L.dz; };
const linked = (a, b) => !!(G && G.links && G.links.length && G.links.some(L => !L.door && ((L.a === a.id && L.d === b.id) || (L.a === b.id && L.d === a.id)) && linkOn(L)));
const engaged = m => m.alive && G.models.some(o => o.alive && o.side !== m.side && touching(m, o));
const hasCZ = m => m.alive && !m.traitor && !(m.lent && !m.st.charged) && !m.prone && !engaged(m) && !m.ringOn && m.on == null && !m.engine;
const selM = () => sel == null ? null : G.models[sel];
const nm = m => U(m).name;
const isHero = m => !!U(m).hero;
const isCav = m => !!(m.mount && m.mount.alive);
const footBase = m => isCav(m) ? MOUNTS[m.mount.key].base : U(m).base;   // the size on the table: a mounted rider stands on his Mount's base (40 mm), a rider on foot on his own (25 mm)
const isMonster = m => !!(U(m).flags.monster || (isCav(m) && MOUNTS[m.mount.key].monster));
const armyOf = m => G && G.sides && G.sides[m.side] ? G.sides[armySide(m)].key : null;
const flag = (m, f) => (f === 'mightyHero' && m.uid === 'bolg' && (m.deathN || 0) >= 8) ? 1   // The Bringer of Death: Mighty Hero after eight kills
  : (f === 'masterBattle' && armyOf(m) === 'GUN' && m.general && (m.uid === 'azog' || m.uid === 'bolg')) ? 5   // Commander of Legions (Army of Gundabad): a General who is Azog or Bolg has Master of Battle (5+)
  : (f === 'terror' && m.uid === 'bolg' && (m.deathN || 0) >= 2) ? 1   // The Bringer of Death: Terror after two kills in Combat
  : (f === 'harbinger' && m.uid === 'bolg' && (m.deathN || 0) >= 5) ? 12   // The Bringer of Death: Harbinger of Evil (12") after five kills
  : f === 'poisoned' && armyOf(m) === 'HAR' && U(m).flags.poisoned === 'bow' ? 'all'   // The Scorpion's Sting (Harad): Poisoned Attacks (bow) become Poisoned Attacks on all weapons
  : f === 'harbinger' && armyOf(m) === 'HAR' && (m.uid === 'mumak' || m.uid === 'royal_mumak') ? 12   // War Beasts from the South (Harad): friendly Mûmakil are Harbingers of Evil (12")  : U(m).flags[f] || (isCav(m) && MOUNTS[m.mount.key].flags && MOUNTS[m.mount.key].flags[f]) || (f === 'resistMagic' && armyOf(m) && armyResist(m) ? 1
  : U(m).flags[f] || (isCav(m) && MOUNTS[m.mount.key].flags && MOUNTS[m.mount.key].flags[f]) || (f === 'resistMagic' && armyOf(m) && armyResist(m) ? 1
  : f === 'blades' && armyOf(m) === 'MM' && (m.uid === 'mordor_cap' || m.uid === 'mordor_orc') ? 1   // The Dead City (Minas Morgul)
  : f === 'resistMagic' && passOn(m) && m.pass.uid !== 'gimli' ? 1   // Pippin or Merry rides along
  : f === 'fearless' && armyOf(m) === 'RO' ? 1   // "For Death and Glory" (Ride Out)
  : f === 'terror' && armyOf(m) === 'RO' && isCav(m) && G.sides[m.side].deepHorn === G.turn ? 1   // the horn of Helm Hammerhand (Ride Out): Cavalry, until the end of the turn
  : f === 'fearless' && m.greatTroll ? 1   // Greatest of the Trolls (The Black Gate)
  : f === 'woodland' && scoutMarch(m) ? 1
  : f === 'backstab' && armyOf(m) === 'COR' && kwHas(m, 'Corsair') ? 1   // The Last Stroke of Doom (Corsair Fleets): friendly Corsairs have Backstabbers
  : (f === 'fearless' || f === 'sharpshooter') && armyOf(m) === 'COR' && m.general && m.uid === 'corsair_captain' ? 1   // The Fleetmaster: the General Captain is Fearless and Sharpshooter
  : f === 'fearless' && (armyOf(m) === 'FP' || (armyOf(m) === 'BF' && kwHas(m, 'Fellowship'))) && frodoAlive(m.side) ? 1   // You have my sword: friendly Fellowship models are Fearless while Frodo lives
  : f === 'woodland' && m.uid === 'boromir' && armyOf(m) === 'BF' ? 1   // the golden belt (Gifts of Galadriel)
  : f === 'fearless' && U(m).flags.touchHim && slainTheoden(m.side) ? 1   // I shall kill you if you touch him (Éowyn)
  : f === 'fearless' && m.uid === 'boromir' && hobbitNear(m) ? 1   // Protect the little ones!: Fearless within 3" of a friendly Fellowship Hobbit
  : (f === 'woodland' || f === 'mountain') && armyOf(m) === 'FP' ? 1   // Traverse the Wilderness: Woodland Creature and Mountain Dweller
  : f === 'generalHunter' && m.uid === 'lurtz' && armyOf(m) === 'LS' ? 1
  : f === 'generalHunter' && m.general && (U(m).flags.tribalKing || (armyOf(m) === 'NUM' && U(m).unique)) ? 1   // The Line of Kings (Numenor): the Unique General gains General Hunter
  : f === 'resistMagic' && m.on != null && G.models[m.on] && sigilsOn(G.models[m.on]) ? 1 : undefined);
const eaglesComing = m => ['EG', 'RA'].includes(armyOf(m));   // the armies with "The Eagles are Coming!"
/* Gifts of Galadriel (Breaking of the Fellowship): is this one of the named members, in that army? */
const gifted = (m, ...uids) => uids.includes(m.uid) && armyOf(m) === 'BF';
const nearLorien = m => alive(m.side).some(o => o !== m && kwHas(o, 'Lothlórien') && edge(o, m) <= 3);
/* an Elven weapon in hand: his own, Sting, the Daggers of the Noldorin, or Aragorn's Elven dagger when he does not fight two-handed */
const elvenArms = (m, twoHanded) => !!(U(m).melee.elven || m.gear.sting || gifted(m, 'merry_fp', 'pippin_fp') || (gifted(m, 'aragorn_strider') && !twoHanded));
/* the race that suffers D3 Wounds from his Strikes, if any (Elfbane; Uruk-haibane on Aragorn's Elven dagger) */
const baneOf = (m, twoHanded) => U(m).flags.bane || (gifted(m, 'aragorn_strider') && !twoHanded ? 'Uruk-hai' : null);
/* Resistant to Magic from the army or a friend: Lothlórien models in their own army, models within 6" of Gil-galad in Lindon
   (The Power of the Noldor) and Rivendell models within 3" of Lindir (Songs of Elbereth) */
function armyResist(m) {
  const key = armyOf(m), near = (o, r) => o.alive && o !== m && o.side === m.side && edge(o, m) <= r;
  if (key === 'LL' && U(m).kw.includes('Lothlórien')) return true;
  if (key === 'BE') return true; // Natural Resistance (The Beornings)
  if (U(m).kw.includes('Eagle') && G.models.some(o => U(o).flags.masterOfBirds && near(o, 12))) return true;   // Master of Birds (Radagast)
  // Blood of Numenor (Numenor): Numenor models within 6" of a friendly Unique Numenor Hero have Resistant to Magic
  if (key === 'NUM' && kwHas(m, 'Númenor') && alive(m.side).some(o => o !== m && U(o).unique && kwHas(o, 'Númenor') && edge(o, m) <= 6)) return true;
  if (key === 'LIN' && G.models.some(o => o.uid === 'gilgalad' && near(o, 6))) return true;
  return U(m).kw.includes('Rivendell') && G.models.some(o => U(o).flags.songs && near(o, 3));
}
/* Relentless March (Lurtz's Scouts: every model) and "Their pace has quickened" (Uglúk's Scouts: Uruk-hai): Move 8" and Woodland Creature */
const scoutMarch = m => armyOf(m) === 'LS' || (armyOf(m) === 'US' && U(m).kw.includes('Uruk-hai'));
const kwHas = (m, k) => U(m).kw.includes(k);

/* outnumbered in its Combat (Rules Manual: Supporting models never count) */
const slainTheoden = side => G && G.models ? G.models.find(o => o.side === side && o.uid === 'theoden' && !o.alive && o.slain) : null;
function outnumbered(m) {
  if (!G || G.phase !== 'fight' || !G.fights) return false;
  const f = G.fights.find(x => x[m.side] && x[m.side].includes(m.id)); if (!f) return false;
  const n = side => f[side].filter(i => G.models[i].alive).length;
  return n(other(m.side)) > n(m.side);
}
/* Hatred (X): +1 To Wound in Strikes against X. The Age of Men is Over: Mordor Orcs within 3" of Gothmog have Hatred (Man) */
function hatredOf(w, t) {
  if (U(w).flags.hatred && kwHas(t, U(w).flags.hatred)) return 1;
  if (kwHas(t, 'Man') && kwHas(w, 'Mordor Orc') && alive(w.side).some(g => flag(g, 'ageOfMen') && edge(g, w) <= 3)) return 1;
  return 0;
}
/* The time of the Orc has come: until the end of the turn, friendly Mordor Orcs within 12" of Gothmog re-roll failed To Wound rolls in Strikes */
const orcTime = w => kwHas(w, 'Mordor Orc') && G.sides[w.side] && G.sides[w.side].orcTime === G.turn && alive(w.side).some(g => flag(g, 'timeOfOrc') && edge(g, w) <= 12);
function S(m) {
  const u = U(m); let [mv, f, sh, s, d, a, w, c, i] = u.stats;
  if (m.fx && m.fx.smoked) f = Math.ceil(f / 2);   // Smoke Bombs: Fight halved until the End Phase (rounded up, as for the invisible halving in topF)
  if (armyOf(m) === 'COR' && m.general && m.uid === 'corsair_captain') { a = 3; w = 3; }   // The Fleetmaster (Corsair Fleets): Attacks and Wounds 3
  if (passOn(m) && m.pass.uid !== 'pippin') a = 3;   // Éowyn while Merry rides with her, Legolas while Gimli rides with him
  if (m.withered) s -= m.withered;   // Wither
  if (m.drained) c += m.drained;     // Drain Courage
  if (u.flags.endRace && G && G.models && G.models.some(o => o.alive && o.side !== m.side && touching(o, m) && kwHas(o, 'Man'))) f += 1;   // End the Race of Men
  // a shield gives +1 Defence, but not to a model that also carries a bow, crossbow, two-handed weapon or pike (Rules Manual p.111)
  const wpMis = MISSILES[m.gear.missile || m.gear.missileKeep];
  if (u.flags.pavise && !engaged(m)) d += 3;   // Pavise (Tabletop Admiral): +3 Defence rather than +1, not while Engaged in Combat; the shield rule below is unchanged
  // Expert Rider: a mounted model with a bow and a shield keeps that +1
  const bowOnly = wpMis && wpMis.bow && !(u.flags.expertRider && isCav(m));
  if (u.flags.shieldBow && bowOnly) d -= 1;   // the Rider of Rohan on foot: his Defence of 5 counts the shield
  if ((m.gear.shield || m.gear.shieldThrown) && !u.shieldBase && !bowOnly && !m.gear.twoH && !m.gear.pike) d += 1;
  else if ((m.gear.shield || m.gear.shieldThrown) && flag(m, 'shieldThrow')) d += 1;   // Lurtz: the Shield Throw text says he keeps the +1 Defence of his shield (data.js)
  if (u.shieldBase && m.noShield) d -= 1;
  if (m.gear.armour) d += m.gear.armour;
  if (u.flags.pride && G.models.some(o => o.alive && o.uid === 'imrahil' && o.side === m.side && edge(o, m) <= 3)) f += 1;
  if (u.flags.ridersOfEorl && G.models.some(o => o.alive && o.uid === 'eorl' && o.side === m.side && edge(o, m) <= 6)) f += 1;   // Riders of Eorl
  if (m.uid === 'eomer' && m.st && m.st.charged && armyOf(m) === 'GE') f += 1;   // Éomer's Wrath (The Grief of Éomer)
  if (u.flags.twin && G.models.some(o => o.uid === u.flags.twin && o.side === m.side && !o.alive)) s += 1;
  if (m.fx.enrage) { f += 2; s += 2; a += 2; }
  // Kingdom of Rohan: Arise, Riders of Rohan! (+1 Fight on a turn it Charges, within 12" of the army's General) and "Ride for ruin and the world's ending" (+1 Strength for Rohan Cavalry that Charge)
  if (m.st && m.st.charged && flag(m, 'arise') && isCav(m) && G && G.sides && G.sides[m.side] && G.sides[m.side].general != null) { const gen = G.models[G.sides[m.side].general]; if (gen && gen.alive && edge(gen, m) <= 12) f += 1; }
  if (m.st && m.st.charged && isCav(m) && (armyOf(m) === 'RO' || (['KR', 'RE', 'RT', 'RH'].includes(armyOf(m)) && kwHas(m, 'Rohan')))) s += 1;
  if (m.st && m.st.charged && eaglesComing(m) && u.kw.includes('Eagle')) s += 1;   // The Eagles are Coming!
  if (m.st && m.st.charged && m.st.farCharge && isCav(m)) f += 1;   // Faramir's Charge (Minas Tirith)
  if (u.kw.includes('Moria Goblin') && G && G.sides && isDM(m.side) && G.models.some(b => b.alive && b.side === m.side && u !== U(b) && U(b).flags.goblinMastery && edge(b, m) <= 6)) f += 1;
  if (u.flags.manyTentacles && m.w <= 3) a = Math.min(a, 3);
  if (G && G.fx && G.fx.durburz === m.side && u.kw.includes('Moria Goblin')) mv += 2;
  if (G && G.models && u.kw.includes('Beast')) { const dz = G.models.find(o => o.alive && o.side === m.side && o !== m && U(o).flags.darkWild && edge(o, m) <= 12); if (dz) { c = Math.min(c, U(dz).stats[7]); i = Math.min(i, U(dz).stats[8]); } }
  if (scoutMarch(m)) mv = Math.max(mv, 8);
  if (isCav(m)) { const mk = MOUNTS[m.mount.key]; mv = mk.mv; f = Math.max(f, mk.f); s = Math.max(s, mk.s - (m.mount.withered || 0) + (mk.eagle && m.st && m.st.charged && eaglesComing(m) ? 1 : 0)); a = Math.max(a, mk.a); }
  if (m.gob && isCav(m)) { if (m.gob.sh) d += 1; if (!m.st.shot) a += Math.max(0, m.gob.sh + m.gob.bows - 1); }
  if (m.fx.forFrodo) f += 1;
  if (m.gear.kingsGuard) f = Math.max(f, 6);
  if (m.gear.scythe) a += 1;   // Scythe Gauntlets (Gundabad Troll): 4 Attacks
  // Army of the Great Eye heroes
  if (u.flags.darkLord && G && G.models && G.models.some(o => o.alive && o.side === m.side && kwHas(o, 'Ringwraith'))) c = Math.min(c, 4);   // "For the Dark Lord!"
  if (m.st.reckless) { d -= 1; s += 1; }   // Reckless Fighter
  if (m.fx.mimic) { f = Math.max(f, m.fx.mimic.f); a = Math.max(a, m.fx.mimic.a); s = Math.max(s, m.fx.mimic.s); }   // Combat Mimicry
  if (m.fx.essence) { if (m.fx.essence === 'f') f += 1; if (m.fx.essence === 's') s += 1; if (m.fx.essence === 'a') a += 1; }   // Essence Leech
  if (u.flags.brawler && outnumbered(m)) a = Math.max(a, 3);   // Orcish Brawler
  if (u.flags.sweeterMeats && G && G.models && G.models.some(o => o.alive && o.side !== m.side && touching(o, m) && ['Man', 'Elf', 'Dwarf', 'Hobbit'].some(k => kwHas(o, k)))) a += 1;
  // Legions of Mordor
  if (u.flags.tribalKing && m.general) a = Math.max(a, 3);   // Tribal King
  if (u.flags.cultWarrior && G && G.models && G.models.some(o => o.alive && o.side === m.side && o !== m && isHero(o) && kwHas(o, 'Black Dragon') && edge(o, m) <= 3)) f += 1;   // Warrior of the Dragon Cult
  if (u.flags.serpentWeapon && G && G.sides && G.sides[m.side] && G.sides[m.side].razaT != null) { const t = G.models[G.sides[m.side].razaT]; if (t && t.alive && touching(t, m)) f += 2; }   // The Serpent's Weapon
  if (m.fx.hstrike) f = Math.min(10, f + m.fx.hstrike);   // Heroic Strike section: applied after every other effect on Fight Value, max 10
  if (u.flags.corrupted && corrupted(m)) f = Math.min(f, 3);   // The will of men is easily corrupted (Théoden)
  if (m.gear.flail && m.st && m.st.flail) f = Math.min(f, 6);   // Stone Flail (Azog): Fight 6 for the Combat, even after a Heroic Strike
  if (m.bup) { if (m.bup.gnarled) d = Math.max(d, 8); if (m.bup.foul) a = Math.max(a, 4); }   // War Mûmak upgrades: Gnarled Hide, Foul Temperament
  if (G.fx.gale === m.side) mv = Math.ceil(mv / 2);
  return { mv, f, sh, s, d, a, w, c, i };
}
const might = m => (m.M || 0) + (m.freeM || 0);
const mightTxt = m => `${m.M || 0} Might${m.freeM ? ` + ${m.freeM} free this turn` : ''}`;
/* The will of men is easily corrupted (Théoden): within 6" of Gríma his Fight is 3, he declares no Heroic Actions and spends no Will */
const corrupted = m => !!(U(m).flags.corrupted && G && G.models && G.models.some(g => g.alive && !g.undeployed && g.uid === 'grima' && edge(g, m) <= 6));
const will = m => corrupted(m) ? 0 : (m.W || 0) + (m.freeW || 0);
function spendMight(m, n) {
  while (n-- > 0) {
    if (m.freeM > 0) { m.freeM--; continue; }
    // Royal Standard of Rohan (Gamling): a Might Point of a friendly Rohan Hero within 6" is free on a natural 6
    if (isHero(m) && kwHas(m, 'Rohan') && alive(m.side).some(b => b.gear.banner && flag(b, 'standard') && edge(b, m) <= 6)) {
      const r = d6(); log(`Royal Standard of Rohan: ${nm(m)} rolls ${r}${r === 6 ? '; the Might point is free' : ''}.`, m.side); if (r === 6) continue;
    }
    // Legendary Hero (Eorl): the first Might Point he spends each turn is free on a 4+
    if (flag(m, 'legendaryHero') && m.legend !== G.turn) { m.legend = G.turn; const r = d6(); log(`Legendary Hero: ${nm(m)} rolls ${r}${r >= 4 ? '; the Might point is free' : ''}.`, m.side); if (r >= 4) continue; }
    m.M--;
    // Superior Intellect: each Might point spent comes back on a 4+
    if (flag(m, 'intellect')) { const r = d6(); if (r >= 4) { m.M++; log(`Superior Intellect: ${nm(m)} rolls ${r} and keeps the Might point.`, m.side); } else log(`Superior Intellect: ${nm(m)} rolls ${r}; the Might point is spent.`, m.side); }
  }
}
function spendWill(m, n) { while (n-- > 0) { if (m.freeW > 0) m.freeW--; else m.W--; } checkExhaust(m); if (m.W <= 0) banishWill(m); }
/* Will of Evil: a Ringwraith reduced to 0 Will points is banished */
function banishWill(m) { if (m.alive && flag(m, 'willOfEvil') && m.W <= 0) kill(m, 'is banished: its Will is spent (Will of Evil)'); }
/* Will of Evil: a Ringwraith cannot use its last Will point to cast; this is the Will it may spend on a power */
const castWill = m => Math.max(0, will(m) - (flag(m, 'willOfEvil') ? 1 : 0));

/* ================= Setup ================= */
/* the wargear a model of unit uid carries with the chosen options */
function kitOf(uid, gearOpts, extra = {}) {
  const u = UNITS[uid], gear = {};
  let mount = null;
  for (const o of gearOpts) {
    if (o.mount) mount = { key: o.mount, w: MOUNTS[o.mount].w, alive: 1, F: (MOUNTS[o.mount].mwf || [0, 0, 0])[2] };
    for (const k of ['shield', 'lightShield', 'spear', 'banner', 'horn', 'twoH', 'brand', 'cloak', 'pippin', 'merry', 'redshield', 'drum', 'woodSpear', 'lorienGuard', 'mirror', 'trollSpear', 'hammer', 'lance', 'ring', 'kingsGuard', 'sting', 'mithril', 'morgulBlade', 'pike', 'halberd', 'flail', 'club', 'scythe']) if (o[k]) gear[k] = 1;
    if (o.pike) gear.spear = 1;   // an Easterling halberd is a pike (it Supports as a spear) or a two-handed weapon
    if (o.armour) gear.armour = o.armour;
    if (o.noPike) gear.noPike = 1;
    if (o.noHah) gear.noHah = 1;
    if (o.hadhafang) gear.hadhafang = 1;   // Arwen's option: Hadhafang, an Elven hand-and-a-half weapon
    if (o.hahGear) gear.hahGear = 1;
    if (o.noShield) extra.noShield = 1;
    if (o.missile) gear.missile = o.missile;
    if (o.missile2) gear.missile2 = o.missile2;
  }
  if (u.missile && !gear.missile && !gearOpts.some(o => o && o.noMissile)) gear.missile = u.missile;
  if (u.spear && !gearOpts.some(o => o && o.noSpear)) gear.spear = 1;
  if (u.missile2 && !gear.missile2) gear.missile2 = u.missile2;   // a second missile weapon to choose from (the Hasharin: blowpipe or throwing weapons)
  if (u.lance && !gearOpts.some(o => o.noLance)) gear.lance = 1;
  if (u.drum) gear.drum = 1;
  if (u.horn) gear.horn = 1;   // the Horn of Gondor
  if (u.ring) gear.ring = 1;   // Frodo carries the One Ring as his own wargear
  if (u.banner) gear.banner = 1;   // the Golden Throne, the Serpent Banner
  if (u.pike && !gear.noPike) { gear.spear = 1; gear.pike = 1; }
  if (u.cloak) gear.cloak = 1;
  if (u.cavalry) mount = { key: u.cavalry, w: 1, alive: 1, F: 0 };
  return { gear, mount };
}
function makeModel(side, uid, wb, gearOpts, extra = {}) {
  const u = UNITS[uid], id = G.models.length, { gear, mount } = kitOf(uid, gearOpts, extra);
  const ux = gearOpts.filter(o => o && o.up).map(o => o.id);
  const uu = ux.length ? unitWith(uid, ux) : u, w = uu.stats[6];
  const m = Object.assign({
    id, side, uid, wb, x: 0, z: 0, rot: side === 'good' ? Math.PI : 0, alive: 1, prone: 0,
    w, wMax: w, M: uu.mwf ? uu.mwf[0] : 0, W: uu.mwf ? uu.mwf[1] : 0, F: uu.mwf ? uu.mwf[2] : 0,
    freeM: 0, freeW: 0, gear, mount, staff: u.flags.staffOfPower || (uid === 'gandalf_white' && G.sides && G.sides[side] && G.sides[side].key !== 'MOTW') ? 1 : 0, kills: 0, lost: 0, st: {}, fx: {}
  }, extra);
  if (ux.length) m.ux = ux;
  if (gearOpts.some(o => o && o.noStaff)) m.staff = 0;
  if (u.hero && armyOf(m) === 'BF') { gear.cloak = 1; if (uid === 'gimli') m.locks = 3; }   // Shielded from Unfriendly Eyes; Galadriel's locks: three re-rolls
  if (u.flags.marauder) { m.w = m.wMax = 3; m.gob = { sh: 1, bows: 2 }; }
  const pk = gear.pippin ? 'pippin' : gear.merry ? 'merry' : null;
  if (pk) { const [M, W, F] = UNITS[pk].mwf; m.pass = { uid: pk, w: UNITS[pk].stats[6], M, W, F, own: { M: m.M, W: m.W, F: m.F } }; m.M += M; m.W += W; m.F += F; }   // a Passenger: the rider may spend his points
  m.F0 = m.F;
  sizeModel(m); G.models.push(m); return m;
}
function sizeModel(m) {
  const u = U(m);
  if (isCav(m)) { const mk = MOUNTS[m.mount.key]; m.r = mk.base / 50; m.height = mk.look === 'warg' ? 1.95 : mk.look === 'fellbeast' ? 2.9 : mk.look === 'eagle' ? 2.6 : 2.35; }
  else { m.r = u.base / 50; m.height = u.look ? u.look.height : 1.3; }   // a unit with no model yet stands at the infantry height
}
function buildArmies(roster) {
  // 'random' picks one of the battlefields; an unknown or missing map is the original table
  setMap(roster.map === 'random' ? MAP_ORDER[Math.floor(Math.random() * MAP_ORDER.length)] : roster.map);
  G = { v: 3, map: MAP.id, turn: 0, phase: 'deploy', priority: null, chooser: null, active: 'good', roster, scen: roster.scenario, ctrl: Object.assign({ good: 'human', evil: 'human' }, roster.ctrl),
    maxTurns: roster.maxTurns || 0, guide: 1, models: [], sides: {}, fights: [], mv: null, cur: null, standFast: [], powers: [], fx: {}, log: [], over: null, passed: {}, dec: {}, ver: 1 };
  for (const side of ['good', 'evil']) {
    const r = roster.sides[side], A = ARMY[r.key];
    const sd = G.sides[side] = { key: r.key, naam: A.naam, start: 0, broken: 0, general: null, lastStand: 0, palantir: 0, forFrodo: 0, voice: { lightning: 0, gale: 0, thunder: 0 }, deceit: null };
    r.warbands.forEach((w, i) => {
      const u = UNITS[w.hero], opts = w.opts.map(id => u.opts.find(o => o.id === id));
      const cap = makeModel(side, w.hero, i, opts, { captain: 1, tier: A.heroes[w.hero] });
      // a War Beast: its Commander (the Hero of the entry) rides it; the Beast is a model of its own, outside the warband count
      if (u.warBeast) { const bu = UNITS[u.warBeast], b = makeModel(side, u.warBeast, i, [], { cmd: cap.id }); cap.on = b.id; cap.seat = 0; if (bu.howdah) b.howdah = Object.assign({ wMax: bu.howdah.w }, bu.howdah); if (bu.flags.orcArchers) b.gear.missile = 'orcbow'; const up = opts.filter(o => o && o.beastUp); if (up.length) b.bup = Object.fromEntries(up.map(o => [o.beastUp, 1])); }
      // a Siege Engine: the engine (a model that never Activates) and its crew; the Siege Veteran is the warband's Captain
      if (u.siege) {
        const e = makeModel(side, u.siege.unit, i, [], { engine: 1, vet: cap.id }); cap.siegeOf = e.id;
        e.ammo = { flame: opts.some(o => o && o.ammo === 'flame'), heads: opts.some(o => o && o.ammo === 'heads') }; if (opts.some(o => o && o.ammo === 'swift')) e.ammo.swift = true;
        const drum = opts.some(o => o && o.crewDrum);
        for (const [cu, n] of u.siege.crew) for (let k = 0; k < n; k++) makeModel(side, cu, i, cu === 'catapult_troll' && drum ? [{ id: 'drum', drum: 1 }] : [], { siegeOf: e.id });
      }
      if (u.companion) makeModel(side, u.companion, i, opts.filter(o => o && o.both), { tier: A.heroes[w.hero] });
      for (const f of w.f) for (let k = 0; k < f.n; k++) {
        const fu = UNITS[f.uid];
        if (fu.crew) {
          const drum = { id: 200 + G.models.length, kind: 'drum', drumKind: fu.drumKind, owner: side, x: 0, z: 0, r: fu.drumKind === 'blackshield' ? .3 : .55, w: 3, d: 10, carried: fu.drumKind === 'blackshield' ? 1 : 0 };
          for (let c = 0; c < fu.crew[1]; c++) { const cm = makeModel(side, fu.crew[0], i, [], { drumOf: drum.id, crewRole: c ? 'bearer' : 'drummer' }); if (!c) cm.drumHolder = drum; }
        } else makeModel(side, f.uid, i, f.opt ? [UNITS[f.uid].opts.find(o => o.id === f.opt)] : [], A.tiers && A.tiers[f.uid] ? { tier: A.tiers[f.uid] } : {});
      }
      // the crew of a War Mûmak's Howdah: up to 12 Haradrim Warriors ride in it (the Mûmak War Leader's other followers deploy outside)
      if (u.warBeast && u.howdahCrew) G.models.filter(m => m.side === side && m.wb === i && u.howdahCrew.includes(m.uid)).slice(0, 12).forEach((m, k) => { m.on = cap.on; m.seat = k + 1; });
      if (u.name === r.gen && sd.general == null) {
        cap.general = 1; sd.general = cap.id;
        if (r.key === 'GE' && w.hero === 'eomer') cap.priceGrief = 1;   // Éomer's Wrath: always under The Price of Grief
        // The Fleetmaster (Corsair Fleets): the General Captain has 3 Wounds (his 3 Attacks are in S())
        if (r.key === 'COR' && w.hero === 'corsair_captain') cap.w = cap.wMax = 3;
        // Greatest of the Trolls (The Black Gate): a Mordor Troll Chieftain General is a Hero of Valour, Fearless, +1 Might, Will and Fate
        if (r.key === 'BG' && w.hero === 'troll_chief') { cap.greatTroll = 1; cap.tier = 'valour'; cap.M++; cap.W++; cap.F++; cap.F0 = cap.F; }
      }
    });
    // "The Fellowship is always deployed as a single Warband" (TTA): everyone joins the General's warband and he is its only Captain
    if (r.key === 'FP') {
      const own = G.models.filter(m => m.side === side), cap = G.models[sd.general] || own.find(m => m.captain);
      for (const m of own) { m.wb = cap.wb; if (m !== cap) m.captain = 0; }
    }
    // "Legolas & Gimli" (Road to Helm's Deep): with both in the army Gimli starts as a Passenger on Legolas' horse
    if (r.key === 'RH') { const [l, g] = ['legolas', 'gimli'].map(u => G.models.find(m => m.side === side && m.uid === u)); if (l && g && isCav(l)) seatPassenger(l, g); }
    sd.start = G.models.filter(m => m.side === side && !m.engine).length + G.models.filter(m => m.side === side && m.pass && m.pass.mid == null).length;
  }
  setupObjectives();
  deployAuto();
  G.props = []; placeMirror(); placeDrums(); placeNests(); placeGreatEye();
  for (const m of G.models.filter(m => flag(m, 'fromTheDeep'))) { m.alive = 0; m.reserve = 1; }
}
function deployAuto() {
  for (const side of ['good', 'evil']) {
    const wbs = [...new Set(G.models.filter(m => m.side === side).map(m => m.wb))];
    wbs.forEach(wb => deployWarband(side, wb));
  }
}
/* the default spot of one warband: its share of the zone's width, the Captain first and his warband round him */
function deployWarband(side, wb) {
    const sg = edgeSg(side), wbs = [...new Set(G.models.filter(m => m.side === side).map(m => m.wb))], i = wbs.indexOf(wb);
    {
      const ms = G.models.filter(m => m.side === side && m.wb === wb && m.on == null);
      const cx = Math.max(-19, Math.min(19, -24 + (i + .5) * 48 / wbs.length)), cz = sg * (HALF - zoneDepth() / 2 - 1);
      const eng = ms.find(m => m.engine);
      const cap = eng || ms.find(m => m.captain) || ms.find(m => m.cmd != null);   // a War Beast stands in for its Commander, a Siege Engine for its crew
      // A Captain on a big base (the Balrog) stands at the front of the zone with its warband behind it:
      // in the middle of a ring of its own warriors it would be boxed in and could not move at all.
      const big = cap.r >= 1 || !!eng;
      let ccx = cx, ccz = cz;
      // a Siege Engine is deployed wholly within 6" of its table edge, facing the enemy, with room behind it for its crew
      if (eng) { cap.rot = sg > 0 ? Math.PI : 0; for (let t = 0; t < 40; t++) { const x = cx + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * .8, z = sg * (HALF - eng.r - 1.3); if (!blockedAt(x, z, eng, 1)) { ccx = x; ccz = z; break; } } }
      else if (big) search: for (let row = 0; row < 4; row++) for (let t = 0; t < 15; t++) {
        // the front edge first, straight ahead of the warband's spot, then a little to either side or further back, clear of terrain
        const x = cx + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * .8, z = sg * (HALF - zoneDepth() + cap.r + .3 + row * 1.5);
        if (inZone(side, x, z, cap.r) && !blockedAt(x, z, cap, 1)) { ccx = x; ccz = z; break search; }
      }
      // a Captain whose spot is taken by a tree, rock or wall stands at the nearest clear spot instead (a big one too, when the front row had no room)
      if (!eng && (!inZone(side, ccx, ccz, cap.r) || blockedAt(ccx, ccz, cap, 1))) for (let t = 1; t < 400; t++) {
        const rr = .45 * Math.sqrt(t), a = t * 2.39996, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
        if (inZone(side, x, z, cap.r) && !blockedAt(x, z, cap, 1)) { ccx = x; ccz = z; break; }
      }
      place(cap, ccx, ccz);
      // the crew of a Siege Engine stand in base contact with it, beside it and behind it, ready to fire
      const atGun = new Set();
      if (eng) for (const m of ms.filter(m => m.siegeOf === eng.id)) for (const deg of [90, -90, 135, -135, 180, 60, -60, 110, -110, 155, -155]) {
        const a = eng.rot + deg * Math.PI / 180, x = ccx + Math.sin(a) * (eng.r + m.r + .02), z = ccz + Math.cos(a) * (eng.r + m.r + .02);
        if (inZone(side, x, z, m.r) && !blockedAt(x, z, m, 1)) { place(m, x, z); atGun.add(m); break; }
      }
      let k = 0;
      for (const m of ms) if (m !== cap && !atGun.has(m)) for (let t = 0; t < 200; t++, k++) {
        const ring = Math.floor(Math.sqrt(k / 2)) + 1, ang = k * 2.39996, rr = big ? Math.min(cap.r + 4.5, cap.r + .3 + ring * 1.05) : Math.min(5.2, .9 + ring * 1.05);
        const x = ccx + Math.cos(ang) * rr, z = ccz + Math.sin(ang) * rr * (big ? 1 : .8);
        if (inZone(side, x, z, m.r) && !blockedAt(x, z, m, 1)) { place(m, x, z); k++; break; }
      }
    }
}
/* ================= Matched Play deployment (Matched Play Guide p.12-19) =================
   Domination first has its objectives placed by the players: one in the centre, then the winner of a roll-off places one
   at least 12″ from the others and 6″ from every edge, the other player the next, and they alternate the last two.
   Then both roll again: the winner picks a deployment zone and deploys one Warband, and the players alternate Warbands
   (a player whose Warbands are all down lets the other deploy the rest). A Warband not yet deployed is off the table:
   its models are not drawn and cannot be touched. */
const hiddenM = m => !!(G && G.phase === 'deploy' && m.undeployed);
const wbsOf = side => [...new Set(G.models.filter(m => m.side === side).map(m => m.wb))];
const depLeft = side => wbsOf(side).filter(wb => !G.dep.done[side].includes(wb) && !(G.dep.tr && side === 'evil' && wb === G.dep.tr.wb));
const capOf = (side, wb) => G.models.find(m => m.side === side && m.wb === wb && m.captain);
/* a Mirror, Drum or Nest stays off the table with its Warband */
function propHidden(o) {
  if (!G || G.phase !== 'deploy' || !G.dep) return false;
  const own = G.models.filter(m => m.side === o.owner);
  if (o.kind === 'mirror') { const g = own.find(m => m.gear.mirror); return !!g && hiddenM(g); }
  if (o.kind === 'drum') { const c = own.filter(m => m.drumOf === o.id); return c.length > 0 && c.every(hiddenM); }
  if (o.kind === 'nest') { const d = own.filter(m => flag(m, 'nest')); return d.length > 0 && d.every(hiddenM); }
  return false;
}
/* the edge a model deploys from, and the model it must stay within 6″ of: Gríma the traitor belongs to an enemy Warband here */
const zoneSide = m => m.traitor ? other(m.side) : m.side;
const leaderOf = m => m.traitor && G.dep && G.dep.tr ? G.models[G.dep.tr.hero] : G.models.find(o => o.side === m.side && o.wb === m.wb && o.captain);
const canDeployNow = m => !G.dep || !!(G.dep.cur && m.side === G.dep.cur.side && m.wb === G.dep.cur.wb && !m.undeployed);
function rollOff(title) {
  const t = [];
  for (;;) {
    const g = d6(), e = d6(); t.push([g, e]);
    if (g !== e) { const w = g > e ? 'good' : 'evil'; tray(title, [{ label: 'Good', side: 'good', dice: [g] }, { label: 'Evil', side: 'evil', dice: [e] }, { label: 'Winner', side: 'n', dice: [], ok: true, res: SIDE[w].naam }]); return { win: w, g, e }; }
  }
}
function depStart() {
  if (!G || !G.guide) return;
  G.dep = { stage: G.scen === 'domination' ? 'objectives' : 'zone', who: 'good', cur: null, done: { good: [], evil: [] } };
  for (const m of G.models) m.undeployed = 1;
  depContinue();
}
/* where an objective may go now; '' when the spot is fine */
function objSpotWhy(x, z) {
  if (Math.abs(x) > HALF - 6 + 1e-6 || Math.abs(z) > HALF - 6 + 1e-6) return 'less than 6″ from a table edge';
  const near = G.obj.find(o => Math.hypot(o.x - x, o.z - z) - 2 * OBJR < 12 - 1e-6); if (near) return 'less than 12″ from another objective';
  if (terrainBlock(x, z, OBJR + .3, 1)) return 'in the way of the terrain';
  return '';
}
function objSpots() { const out = []; for (let x = -HALF + 6; x <= HALF - 6; x += 1) for (let z = -HALF + 6; z <= HALF - 6; z += 1) if (!objSpotWhy(x, z)) out.push([x, z]); return out; }
function depPlaceObj(side, x, z) {
  const D = G.dep; if (!D || D.stage !== 'objectives' || side !== D.who) return false;
  const why = objSpotWhy(x, z); if (why) { flash(`An objective cannot go there: ${why}.`); return false; }
  G.obj.push({ id: G.obj.length, kind: 'obj', x, z, r: OBJR }); G.ver++;
  log(`${SIDE[side].naam} places objective ${G.obj.length}.`, side);
  D.who = other(side);
  // when no spot is left that keeps 12″ from the others, the next objective goes where it is farthest from them
  if (G.obj.length < 5 && !objSpots().length) {
    let best = null, bd = -1;
    for (let gx = -HALF + 6; gx <= HALF - 6; gx += .5) for (let gz = -HALF + 6; gz <= HALF - 6; gz += .5) { if (terrainBlock(gx, gz, OBJR + .3, 1)) continue; const d = Math.min(...G.obj.map(o => Math.hypot(o.x - gx, o.z - gz))); if (d > bd) { bd = d; best = [gx, gz]; } }
    if (best) { G.obj.push({ id: G.obj.length, kind: 'obj', x: best[0], z: best[1], r: OBJR }); log(`No spot was left 12″ from the others: objective ${G.obj.length} goes where it is farthest from them.`); D.who = other(D.who); }
  }
  depContinue();
  return true;
}
function aiObjSpot(side) { const sp = objSpots(); return sp.length ? sp[Math.floor(Math.random() * sp.length)] : null; }
/* The roll-off winner picks the other edge: everything set up so far turns half a circle round the centre of the table */
function swapEdges() {
  G.edge = { good: -edgeSg('good'), evil: -edgeSg('evil') };
  for (const m of G.models) { m.x = -m.x; m.z = -m.z; m.rot = (m.rot || 0) + Math.PI; }
  for (const o of G.props || []) { o.x = -o.x; o.z = -o.z; }
  setupSupplies();
  G.ver++;
}
async function depContinue() {
  const g0 = G; if (!G || G.phase !== 'deploy' || !G.dep || G.dep.asking) return;
  const D = G.dep, alive0 = () => G === g0 && G.phase === 'deploy';
  if (D.stage === 'objectives') {
    if (G.obj.length < 5) {
      if (!D.objWin) { const r = rollOff('Domination · placing objectives'); D.objWin = r.win; D.who = r.win; log(`${SIDE[r.win].naam} wins the roll-off (${r.g} against ${r.e}) and places the second objective; the players then take turns.`, r.win); }
      return refresh();
    }
    D.stage = 'zone';
  }
  if (D.stage === 'zone') {
    if (!D.zoneWin) { const r = rollOff('Deployment roll-off'); D.zoneWin = r.win; D.zoneRoll = [r.g, r.e]; }
    const w = D.zoneWin; D.who = w;
    let swap;
    if (isAI(w)) swap = window.AI && AI.chooseEdge ? AI.chooseEdge(w) : false;
    else {
      D.asking = 1; refresh();
      const near = edgeSg(w) > 0 ? 'south' : 'north', far = near === 'south' ? 'north' : 'south';
      const r = await ask(`<h3>Deployment zone</h3><p><b class="${w}">${SIDE[w].naam}</b> wins the roll-off (${D.zoneRoll[0]} against ${D.zoneRoll[1]}) and picks the deployment zone, then deploys the first Warband. The armies then take turns, one Warband at a time.</p>
        <div class="btnrow"><button class="seal" data-v="keep">The ${near} edge (marked now)</button><button data-v="swap">The ${far} edge</button></div>`, w);
      if (!alive0()) return; D.asking = 0; swap = r.v === 'swap';
    }
    if (swap) swapEdges();
    log(`${SIDE[w].naam} deploys from the ${edgeSg(w) > 0 ? 'south' : 'north'} edge and places the first Warband.`, w);
    if (!NET || NET.role !== 'guest') homeCam(humanSide() || 'good');
    D.stage = 'warbands'; D.who = w;
  }
  if (D.stage === 'warbands') {
    if (D.cur) return refresh();
    if (!D.trAsked) {
      D.trAsked = 1;
      const g = alive('evil').find(o => flag(o, 'wormtongue'));
      if (g) { D.asking = 1; refresh(); await chooseTraitor(g); if (!alive0()) return; D.asking = 0; }
    }
    const side = D.who, left = depLeft(side);
    if (!left.length) return depFinish();
    let wb = left[0];
    if (left.length > 1 && !isAI(side)) {
      D.asking = 1; refresh();
      const r = await ask(`<h3>Deploy a Warband</h3><p><b class="${side}">${SIDE[side].naam}</b>: which Warband goes on the table now?</p>
        <div class="choice">${left.map(k => { const c = capOf(side, k), n = G.models.filter(m => m.side === side && m.wb === k && !m.reserve).length; return `<button data-v="${k}">${esc(nm(c))} · ${n} model${n > 1 ? 's' : ''}</button>`; }).join('')}</div>`, side);
      if (!alive0()) return; D.asking = 0; wb = +r.v; if (!left.includes(wb)) wb = left[0];
    } else if (left.length > 1 && window.AI && AI.chooseWarband) wb = AI.chooseWarband(side, left);
    if (canAmbush(side, wb)) {
      D.asking = 1; refresh(); const keep = await keepAmbush(side, wb); if (!alive0()) return; D.asking = 0;
      if (keep) {   // in reserve: that counts as placing the Warband
        for (const m of G.models.filter(m => m.side === side && m.wb === wb)) { m.undeployed = 0; m.alive = 0; m.reserve = 1; m.x = 1000 + m.id * 3; m.z = 1000; }
        G.ver++; D.done[side].push(wb); D.who = depLeft(other(side)).length ? other(side) : side; log(`${SIDE[side].naam} keeps the Warband of ${nm(capOf(side, wb))} in reserve (Mercenary Ambush).`, side);
        return depContinue();
      }
    }
    revealWarband(side, wb);
    D.cur = { side, wb };
    log(`${SIDE[side].naam} deploys the Warband of ${nm(capOf(side, wb))}.`, side);
    refresh();
  }
}
/* A Traitor Within: before either Army deploys Gríma's player picks: with Saruman's Warband, or among the enemy with a Hero of theirs.
   Without Saruman only the second is open to him. */
async function chooseTraitor(g) {
  const s = alive(g.side).find(o => o.uid === 'saruman'), hs = alive(other(g.side)).filter(o => isHero(o) && o.on == null && !o.reserve);
  let hero = null;
  if (!hs.length) { if (!s) return; }
  else if (isAI(g.side)) { const id = window.AI && AI.traitor ? AI.traitor(g, hs, s) : null; hero = hs.find(o => o.id === id) || (s ? null : hs[0]); }
  else {
    const r = await ask(`<h3>A Traitor Within</h3><p>Where does ${esc(nm(g))} deploy?${s ? '' : ' Without Saruman he hides among the enemy.'}</p><p class="sub">Among the enemy they take him for a friend: they cannot charge or shoot him, though they can target him with Magical Powers. That ends when he charges, burns supplies, or Saruman suffers a Wound.</p>
      <div class="btnrow col">${s ? '<button class="seal" data-v="s">With Saruman’s Warband</button>' : ''}${hs.map(o => `<button data-v="${o.id}">Among the enemy, with ${esc(nm(o))}</button>`).join('')}</div>`, g.side);
    hero = r.v === 's' ? null : hs.find(o => o.id === +r.v) || null;
  }
  if (!hero) { if (s) { g.wb = s.wb; g.captain = 0; log(`${nm(g)} deploys with Saruman.`, g.side); } return; }
  g.traitor = 1; G.dep.tr = { id: g.id, wb: g.wb, hero: hero.id };
  log(`A Traitor Within: ${nm(g)} hides among the enemy, with ${nm(hero)}.`, g.side); G.ver++;
}
/* Gríma is set down near the Hero he serves, once that Hero's Warband stands */
function revealTraitor(g, h) {
  g.undeployed = 0; g.x = 1000; g.z = 1000;
  for (let k = 0; k < 400; k++) {
    const a = k * 2.39996, d = h.r + g.r + .3 + k / 400 * 5.4, x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d;
    if (!inZone(zoneSide(g), x, z, g.r) || blockedAt(x, z, g, 1) || foesOf(g.side).some(o => Math.hypot(o.x - x, o.z - z) - o.r - g.r <= .06)) continue;
    g.x = x; g.z = z; g.rot = h.rot; snap(g); break;
  }
  G.ver++;
}
/* a Warband comes onto the table at its default spot; models that would stand on terrain, on a friend or outside the zone are placed afresh */
function revealWarband(side, wb) {
  const ms = G.models.filter(m => m.side === side && m.wb === wb);
  for (const m of ms) m.undeployed = 0;
  const live = ms.filter(m => m.alive), cap = capOf(side, wb);
  const bad = live.some(m => !inZone(side, m.x, m.z, m.r) || blockedAt(m.x, m.z, m, 1) || (m !== cap && Math.hypot(m.x - cap.x, m.z - cap.z) - cap.r - m.r > 6));
  if (bad) { for (const m of live) { m.x = 1000 + m.id * 3; m.z = 1000; } deployWarband(side, wb); }
  fixProps(side, wb);
  G.ver++;
}
/* the Mirror, a Drum or a Nest that belongs to this Warband is set down near it again when its old spot no longer fits */
function fixProps(side, wb) {
  const ms = G.models.filter(m => m.side === side && m.wb === wb && m.alive);
  const clear = (o, x, z) => Math.abs(x) <= HALF - o.r && Math.abs(z) <= HALF - o.r && !terrainBlock(x, z, o.r) && !G.models.some(q => q.alive && !hiddenM(q) && Math.hypot(q.x - x, q.z - z) < q.r + o.r + .05) && !(G.props || []).some(p => p !== o && !p.gone && Math.hypot(p.x - x, p.z - z) < p.r + o.r);
  const near = (o, c, ok) => { for (let k = 0; k < 160; k++) { const a = k * 2.39996, d = c.r + o.r + .1 + Math.floor(k / 12) * .4, x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; if (clear(o, x, z) && ok(x, z)) { o.x = x; o.z = z; return; } } };
  for (const o of G.props || []) {
    if (o.gone || o.owner !== side) continue;
    if (o.kind === 'mirror') { const g = ms.find(m => m.gear.mirror); if (!g) continue; const ok = (x, z) => Math.hypot(x - g.x, z - g.z) - o.r - g.r <= 6 && inZone(side, x, z, o.r); if (!clear(o, o.x, o.z) || !ok(o.x, o.z)) near(o, g, ok); }
    if (o.kind === 'drum' && !o.carried) { const crew = ms.filter(m => m.drumOf === o.id); if (!crew.length) continue; const ok = (x, z) => inZone(side, x, z, o.r) && crew.some(c => Math.hypot(x - c.x, z - c.z) - o.r - c.r <= 1); if (!clear(o, o.x, o.z) || !ok(o.x, o.z)) near(o, crew[0], ok); }
    if (o.kind === 'nest' && ms.some(m => flag(m, 'nest')) && !clear(o, o.x, o.z)) near(o, o, () => true);
  }
}
function depHint() {
  const D = G.dep, w = D.cur ? D.cur.side : D.who, who = w ? SIDE[w].naam : '';
  if (D.stage === 'objectives') return `Domination: ${who} places objective ${G.obj.length + 1} of 5. Click a spot at least 12″ from the other objectives and 6″ from every table edge.`;
  if (D.stage === 'zone') return `${who} won the deployment roll-off and picks a deployment zone.`;
  if (D.stage === 'warbands' && D.cur && D.tr && D.cur.side !== G.models[D.tr.hero].side && D.cur.wb === D.tr.wb) return `A Traitor Within: place ${nm(G.models[D.tr.id])} within 6″ of ${nm(G.models[D.tr.hero])}, inside the enemy deployment zone. Press the button when he stands where you want him.`;
  if (D.stage === 'warbands' && D.cur) { const n = depLeft('good').length + depLeft('evil').length - 1; return `${who} deploys the Warband of ${nm(capOf(D.cur.side, D.cur.wb))}: within ${zoneDepth()}″ of the own edge and 6″ of the Captain. Then press Warband placed${n ? ` (${n} more Warband${n > 1 ? 's' : ''} to come)` : ''}.`; }
  return 'Deployment.';
}
function depDone(side) {
  const D = G.dep; if (!D || !D.cur || D.cur.side !== side) return false;
  const { wb } = D.cur, bad = deployProblems(side, wb); if (bad) { flash(bad); return false; }
  D.done[side].push(wb); D.cur = null; undo = []; sel = null; clearGroup(); G.propSel = null;
  const T = D.tr;
  if (T && !T.done && G.models[T.hero].side === side && G.models[T.hero].wb === wb) {   // now Gríma joins that Warband
    T.done = 1; D.cur = { side: other(side), wb: T.wb }; revealTraitor(G.models[T.id], G.models[T.hero]);
    log(`${nm(G.models[T.id])} slips in among the Warband of ${nm(G.models[T.hero])}.`, other(side)); refresh(); return true;
  }
  if (T && T.done && side !== G.models[T.hero].side && wb === T.wb) side = other(side);   // the turn goes on as if that Warband had just been placed
  D.who = depLeft(other(side)).length ? other(side) : side;
  if (!depLeft('good').length && !depLeft('evil').length) { depFinish(); return true; }
  depContinue();
  return true;
}
async function depFinish() {
  const D = G.dep; if (!D || D.stage === 'done') return;
  D.stage = 'done'; D.who = null;
  for (const m of G.models) m.undeployed = 0;
  log('Both armies are deployed.');
  await advance();
}
/* ================= Scenarios: objectives and supply markers ================= */
const OBJR = .5, SUPR = .75;
const scenOf = () => SCENARIOS.find(s => s.id === (G && G.scen)) || SCENARIOS[0];
const zoneDepth = () => (G && G.zone) || 12;
/* which board edge an army deploys from: +1 is the +z edge (Good's by default), -1 the -z edge; the deployment roll-off can swap them */
const edgeSg = side => (G && G.edge && G.edge[side]) || (side === 'evil' ? -1 : 1);
function setupObjectives() {
  G.obj = []; G.zone = scenOf().zone || 12;
  const free = (x, z, r) => !terrainBlock(x, z, r + .3, 1) && Math.abs(x) <= HALF - 6 && Math.abs(z) <= HALF - 6;
  if (G.scen === 'domination' && G.guide) G.obj.push({ id: 0, kind: 'obj', x: 0, z: 0, r: OBJR });
  else if (G.scen === 'domination') {
    // centre first, then two pairs mirrored through the centre so neither army is favoured
    const pts = [[0, 0]], far = (x, z) => pts.every(([a, b]) => Math.hypot(a - x, b - z) >= 12 + 2 * OBJR);
    for (let k = 0; k < 2; k++) for (let t = 0; t < 400; t++) {
      const x = (Math.random() * 2 - 1) * (HALF - 6), z = (Math.random() * 2 - 1) * (HALF - 6);
      if (!free(x, z, OBJR) || !free(-x, -z, OBJR) || !far(x, z) || !far(-x, -z) || Math.hypot(x, z) < 6.5) continue;
      pts.push([x, z], [-x, -z]); break;
    }
    if (pts.length < 5) pts.splice(1, 9, [-14, 6], [14, -6], [14, 8], [-14, -8]);
    pts.forEach(([x, z], i) => G.obj.push({ id: i, kind: 'obj', x, z, r: OBJR }));
  }
  setupSupplies();
}
/* Destroy the Supplies (p.19): three markers per army along the front of its zone, 12″ from the middle of its own edge and halfway to each side edge */
function setupSupplies() {
  const free = (x, z, r) => !terrainBlock(x, z, r + .3, 1) && Math.abs(x) <= HALF - 6 && Math.abs(z) <= HALF - 6;
  G.obj = (G.obj || []).filter(o => o.kind !== 'supply');
  if (G.scen === 'destroy_supplies') {
    let n = 0;
    for (const side of ['good', 'evil']) {
      const sg = edgeSg(side);
      for (const bx of [-12, 0, 12]) {
        let x = bx, z = sg * 12;
        for (let t = 0; t < 40 && !free(x, z, SUPR); t++) { x = bx + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * .5; }
        G.obj.push({ id: n++, kind: 'supply', side, x, z, r: SUPR, gone: 0 });
      }
    }
  }
}
const objLive = () => (G.obj || []).filter(o => !o.gone);
function nearObj(o, side, dist) { return alive(side).filter(m => Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= dist + 1e-6); }
/* Dominant (X): counts as X models near objectives; the highest source counts */
function dominance(m) {
  if (m.engine) return 0;   // a Siege Engine never holds an objective
  let d = 1;
  for (const r of U(m).rules || []) { const k = /^Dominant \((\d+)\)/.exec(r); if (k) d = Math.max(d, +k[1]); }
  if (m.gear.horn) d = Math.max(d, 2);   // War Horn: Dominant (2)
  if (isCav(m) && MOUNTS[m.mount.key].dominant) d = Math.max(d, MOUNTS[m.mount.key].dominant);
  const tw = flag(m, 'twin'); if (tw && alive(m.side).some(o => o.uid === tw && edge(o, m) <= 3)) d = Math.max(d, 2);
  // Wizard's Pupil (Faramir, Minas Tirith): if Faramir's side gave Priority away this turn, Faramir and his Warriors within 3" have Dominant (2)
  if (G.pupil && G.pupil.side === m.side && G.pupil.turn === G.turn) { const fa = alive(m.side).find(o => o.uid === 'faramir'); if (fa && (m === fa || (!isHero(m) && edge(m, fa) <= 3 + 1e-6))) d = Math.max(d, 2); }
  // Protectors of the White Tree (Minas Tirith): within 6" of a friendly Gondor General, this model has Dominant (2)
  const gen = G.models[G.sides[m.side].general]; if (flag(m, 'protectorsTree') && gen && gen.alive && kwHas(gen, 'Gondor') && edge(m, gen) <= 6 + 1e-6) d = Math.max(d, 2);
  if (mGoblin(m) && alive(m.side).some(o => o !== m && flag(o, 'mithrilCrown') && edge(o, m) <= 3)) d = Math.max(d, 2);
  // Doorward of Meduseld (Háma): while Théoden lives, Háma and any Rohan Royal Guard within 6" of him
  if ((flag(m, 'doorward') || (m.uid === 'rohan_guard' && alive(m.side).some(o => flag(o, 'doorward') && edge(o, m) <= 6))) && alive(m.side).some(o => o.uid === 'theoden')) d = Math.max(d, 2);
  if (G.sides[m.side].key === 'FI' && G.sides[m.side].broken) d = Math.max(d, 2);   // Resolute Rohirrim (Fords of Isen)
  const fire = fireObj(m.side); if (fire && Math.hypot(m.x - fire.x, m.z - fire.z) - m.r - fire.r <= 3 + 1e-6) d = Math.max(d, 2);
  // "Forth Eorlingas!" (Riders of Théoden): Cavalry Warriors within 3" of Théoden or Éomer
  if (G.sides[m.side].key === 'RT' && isCav(m) && !isHero(m) && alive(m.side).some(o => (o.uid === 'theoden' || o.uid === 'eomer') && edge(o, m) <= 3)) d = Math.max(d, 2);
  if (G.sides[m.side].key === 'MOTW' && !isCav(m) && !isMonster(m) && !flag(m, 'fly') && alive(m.side).some(o => o !== m && isHero(o) && edge(o, m) <= 3)) d = Math.max(d, 2);
  return d + (passOn(m) ? 1 : 0);   // a Passenger is a model of his own
}
/* "Get a fire going": the Objective Marker Uglúk chose, while he is alive and on the battlefield */
function fireObj(side) {
  const sd = G.sides[side]; if (!sd || sd.fire == null) return null;
  if (!alive(side).some(o => o.uid === 'ugluk')) return null;
  return (G.obj || []).find(o => o.id === sd.fire && o.kind === 'obj') || null;
}
function fireOK(m) {
  if (!m || !m.alive || m.uid !== 'ugluk' || armyOf(m) !== 'US' || G.scen !== 'domination' || G.sides[m.side].fire != null) return null;
  if (G.phase !== 'move' || m.side !== G.active || engaged(m) || m.fx.transfix) return null;
  if (m.st.act === 2 && !m.st.moved) return null;
  if (m.st.act !== 2 && G.cur !== m.id && canActivate(m, true)) return null;
  return objLive().find(o => o.kind === 'obj' && onObj(m, o)) || null;
}
async function getFire(m) {
  const o = fireOK(m); if (!o) return false;
  if (m.st.act !== 2 && G.cur !== m.id && !await beginActivation(m)) return false;
  G.sides[m.side].fire = o.id; G.ver++;
  log(`“Get a fire going”: ${nm(m)} claims an objective. While he lives, friendly models within 3″ of it count as two (Dominant (2)).`, m.side);
  refresh(); return true;
}
/* Sheer Dominance: while Smaug is in range of an objective the enemy counts as having no models there */
const sheer = (o, side, dist) => G.sides[side] && G.sides[side].key === 'DS' && nearObj(o, side, dist).some(m => flag(m, 'smaug'));
const objCount = (o, side, dist) => sheer(o, other(side), dist) ? 0 : nearObj(o, side, dist).reduce((n, m) => n + dominance(m), 0);
/* within range of an Objective or Supply Marker: the 3" of the scenarios */
const byObjective = m => objLive().some(o => (o.kind === 'obj' || o.kind === 'supply') && Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= 3 + 1e-6);
const onObj = (m, o) => Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= .12;
function objPoints(f, e) { if (!f) return 0; if (!e) return 3; if (f >= 2 * e) return 2; return f > e ? 1 : 0; }
function objHolder(o) { const g = objCount(o, 'good', 3), e = objCount(o, 'evil', 3); return g > e ? 'good' : e > g ? 'evil' : null; }
const fightingIds = () => new Set(G.fights.flatMap(f => f.good.concat(f.evil, f.sup.good, f.sup.evil)));
function canBurn(m, ids) { return m.alive && G.fx.gale !== m.side && G.fx.thunder !== m.side && !m.prone && !m.st.cast && !m.st.shot && !m.st.shots && !m.st.noMove && !m.st.knocked && !m.st.hexed && !m.fx.transfix && !m.st.compelled && !engaged(m) && !(ids || fightingIds()).has(m.id); }
async function burnSupplies() {
  if (G.scen !== 'destroy_supplies') return;
  const ids = fightingIds();
  for (const o of objLive()) {
    const who = alive(other(o.side)).find(m => onObj(m, o) && canBurn(m, ids)); if (!who) continue;
    o.gone = 1; o.by = who.side; G.ver++; unmask(who, 'burns the supplies');
    log(`${nm(who)} sets a Supply Marker of ${SIDE[o.side].naam} on fire.`, who.side);
    tray('End Phase · supplies', [{ label: 'Supply Marker destroyed', side: who.side, dice: [], ok: true, res: nm(who) }]);
  }
}
function objStatus() {
  if (!G.obj || !G.obj.length) return '';
  if (G.scen === 'domination') { const p = { good: 0, evil: 0 }; for (const o of G.obj) for (const s of ['good', 'evil']) p[s] += objPoints(objCount(o, s, 3), objCount(o, other(s), 3)); return `Objectives <span class="chip good">${p.good}</span> <span class="chip evil">${p.evil}</span>`; }
  const left = s => G.obj.filter(o => o.side === s && !o.gone).length;
  return `Supplies <span class="chip good">${left('good')}/3</span> <span class="chip evil">${left('evil')}/3</span>`;
}
function objTip(o) {
  if (o.kind === 'mirror') return o.gone ? 'The shattered Mirror of Galadriel' : `Mirror of Galadriel · Defence 8 · ${o.w}/3 Wounds · +1 to Priority if Galadriel or Celeborn touches it; in the End Phase one Hero within 6″ regains all Fate${G.phase === 'deploy' && mine(o.owner) ? ' · click it to move it' : ''}`;
  if (o.kind === 'shards') return o.gone ? 'Isildur carries the shards of Narsil' : 'The shards of Narsil · Isildur takes them up by moving into contact: +1 To Wound with Strikes';
  const g = objCount(o, 'good', 3), e = objCount(o, 'evil', 3);
  if (o.kind === 'obj') return `Objective · within 3″: Good ${g}, Evil ${e}`;
  if (o.gone) return `Supplies of ${SIDE[o.side].naam} · burnt`;
  return `Supplies of ${SIDE[o.side].naam} · within 3″: Good ${g}, Evil ${e}`;
}
/* ================= Lothlórien: the Mirror of Galadriel ================= */
function placeMirror() {
  if (G.props && G.props.length) return;
  G.props = [];
  for (const g of alive().filter(m => m.gear.mirror)) {
    const sg = edgeSg(g.side), r = .79;
    for (let k = 0; k < 60; k++) {
      const a = (k % 12) / 12 * Math.PI * 2, d = 1.4 + Math.floor(k / 12) * .9, x = g.x + Math.sin(a) * d, z = g.z + sg * Math.abs(Math.cos(a)) * d;
      if (Math.hypot(x - g.x, z - g.z) - r - g.r > 6 || Math.abs(x) > HALF - r || Math.abs(z) > HALF - r || terrainBlock(x, z, r)) continue;
      if (G.models.some(o => o.alive && Math.hypot(o.x - x, o.z - z) < o.r + r + .05)) continue;
      G.props.push({ id: 100 + G.props.length, kind: 'mirror', owner: g.side, x, z, r, w: 3, d: 8 }); break;
    }
  }
}
const liveProps = () => (G && G.props || []).filter(o => !o.gone);
/* markers on the ground that models may stand over: the shards of Narsil, a Cave Drake's Nest, a Gold Marker */
const FLATPROP = ['shards', 'nest', 'gold', 'greatEye'];
function moveMirror(o, x, z) {
  const gal = alive(o.owner).find(m => m.gear.mirror);
  if (gal && Math.hypot(x - gal.x, z - gal.z) - o.r - gal.r > 6) { refresh(); return flash('The Mirror must stand within 6″ of Galadriel.'); }
  if (!inZone(o.owner, x, z, o.r)) { refresh(); return flash('The Mirror must stand in your deployment zone.'); }
  if (terrainBlock(x, z, o.r) || G.models.some(m => m.alive && Math.hypot(m.x - x, m.z - z) < m.r + o.r + .02)) { refresh(); return flash('There is no room for the Mirror there.'); }
  o.x = x; o.z = z; G.ver++; refresh(); flash('The Mirror is set down.');
}
function mirrorPrio() {
  for (const o of liveProps().filter(o => o.kind === 'mirror')) if (alive(o.owner).some(m => (m.uid === 'galadriel' || m.uid === 'celeborn') && Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= .12)) return o.owner;
  return null;
}
async function mirrorFate() {
  for (const o of liveProps().filter(o => o.kind === 'mirror')) {
    const near = alive(o.owner).filter(m => isHero(m) && Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= 6 && m.F < (m.F0 != null ? m.F0 : (U(m).mwf || [0, 0, 0])[2]));
    if (!near.length) continue;
    const h = near.sort((a, b) => (b.F0 - b.F) - (a.F0 - a.F) || (TIERS[b.tier] ? TIERS[b.tier].rank : 0) - (TIERS[a.tier] ? TIERS[a.tier].rank : 0))[0];
    const n = h.F0 - h.F; h.F = h.F0; G.ver++;
    log(`The Mirror of Galadriel shows ${nm(h)} what may yet be: ${n} Fate restored.`, o.owner);
    tray('End Phase · Mirror', [{ label: `Mirror: ${nm(h)}`, side: o.owner, dice: [], ok: true, res: `+${n} Fate` }]);
  }
}
/* The Mirror is a Heavy Object (Defence 8, 3 Wounds): enemies touching it and not in a fight strike it in the Fight Phase */
async function attackProps() {
  for (const o of liveProps().filter(o => !o.carried && !FLATPROP.includes(o.kind))) {
    const foes = alive(other(o.owner)).filter(m => Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= .12 && !engaged(m) && !m.prone && !m.fx.transfix && !m.st.knocked);
    if (!foes.length) continue;
    const groups = [];
    for (const m of foes) {
      const st = S(m), need = woundNeed(m.fx.bladewrath ? 6 : st.s, o.d);
      if (!need) { groups.push({ label: `${nm(m)} → ${propName(o)}: S${st.s} vs D${o.d}`, side: m.side, dice: [], ok: false, res: 'cannot harm it' }); continue; }
      for (let i = 0; i < st.a && o.w > 0; i++) {
        const r = need.map(() => d6()), ok = r.every((v, k) => v >= need[k]);
        groups.push({ label: `${nm(m)} strikes ${propName(o)} (${need.join('/')}+)`, side: m.side, dice: r, ok, res: ok ? 'a crack' : 'no harm' });
        if (ok) o.w--;
      }
      if (o.w <= 0) break;
    }
    const pn = o.kind === 'drum' ? propName(o)[0].toUpperCase() + propName(o).slice(1) : 'The Mirror of Galadriel';
    log(o.w > 0 ? `${pn} is struck: ${o.w} Wound${o.w > 1 ? 's' : ''} left.` : `${pn} is ${o.kind === 'drum' ? 'smashed' : 'shattered'}.`, other(o.owner));
    if (o.w <= 0) o.gone = 1;
    G.ver++; tray(`Fight · ${propName(o)}`, groups);
  }
}
/* ================= Depths of Moria ================= */
const propName = o => o.kind === 'greatEye' ? 'the Great Eye Marker' : o.kind === 'nest' ? 'the Nest' : o.kind === 'gold' ? 'a Gold Marker' : o.kind === 'drum' ? (o.drumKind === 'blackshield' ? 'the Blackshield Drum' : 'the Goblin Drum') : 'the Mirror';
const touchProp = (m, o) => Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= .12;
const crewOf = o => alive(o.owner).filter(m => m.drumOf === o.id);
const isDrummer = m => m.drumOf != null;
/* a Goblin Drum plays if one of its Drummers started the turn touching it and is not in a fight;
   a Blackshield Drum plays while its Drummer and Drum Bearer touch each other and one of them is free */
function drumPlaying(o) {
  if (!o || o.gone || o.kind !== 'drum' || !G.turn) return false;
  const crew = crewOf(o);
  if (o.carried) return crew.length >= 2 && touching(crew[0], crew[1]) && crew.some(c => !engaged(c));
  return crew.some(c => (o.start || []).includes(c.id) && !engaged(c) && touchProp(c, o));
}
function placeDrums() {
  for (const d of G.models.filter(m => m.drumHolder)) {
    const crew = G.models.filter(m => m.drumOf === d.drumHolder.id);
    const o = d.drumHolder; delete d.drumHolder;
    if (o.carried) { syncDrum(o); G.props.push(o); continue; }
    const c = crew[0], sg = edgeSg(c.side);
    for (let k = 0; k < 48; k++) {
      const a = k * 2.39996, dd = c.r + o.r + .02 + Math.floor(k / 12) * .4, x = c.x + Math.sin(a) * dd, z = c.z + sg * Math.abs(Math.cos(a)) * dd;
      if (!inZone(c.side, x, z, o.r) || terrainBlock(x, z, o.r) || G.models.some(q => q.alive && Math.hypot(q.x - x, q.z - z) < q.r + o.r + .02) || G.props.some(p => Math.hypot(p.x - x, p.z - z) < p.r + o.r)) continue;
      o.x = x; o.z = z; break;
    }
    G.props.push(o);
  }
}
/* the Blackshield Drum rides on the back of its Bearer */
function syncDrum(o) {
  const b = crewOf(o)[1] || crewOf(o)[0]; if (!b) return;
  o.x = b.x; o.z = b.z;
}
function moveDrum(o, x, z) {
  const crew = crewOf(o);
  if (!crew.some(c => Math.hypot(x - c.x, z - c.z) - o.r - c.r <= 1)) { refresh(); return flash('The Drum must stand within 1″ of one of its Drummers.'); }
  if (!inZone(o.owner, x, z, o.r)) { refresh(); return flash('The Drum must stand in your deployment zone.'); }
  if (terrainBlock(x, z, o.r) || G.models.some(m => m.alive && Math.hypot(m.x - x, m.z - z) < m.r + o.r + .02)) { refresh(); return flash('There is no room for the Drum there.'); }
  o.x = x; o.z = z; G.ver++; refresh(); flash('The Drum is set down.');
}
/* a Drummer touching the Goblin Drum may carry it at half his Move; it is set down behind him */
const carrying = m => isDrummer(m) && (m.st.carry || isAI(m.side)) && liveProps().some(o => o.id === m.drumOf && !o.carried && touchProp(m, o));
function carryDrum(m) {
  const o = liveProps().find(p => p.id === m.drumOf); if (!o || o.carried) return null;
  const prev = { id: o.id, x: o.x, z: o.z };
  for (let k = 0; k < 16; k++) {
    const a = m.rot + Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .39, d = m.r + o.r + .03;
    const x = m.x + Math.sin(a) * d, z = m.z + Math.cos(a) * d;
    if (Math.abs(x) > HALF - o.r || Math.abs(z) > HALF - o.r || terrainBlock(x, z, o.r) || G.models.some(q => q.alive && q !== m && Math.hypot(q.x - x, q.z - z) < q.r + o.r + .02)) continue;
    o.x = x; o.z = z; G.ver++; return prev;
  }
  return prev;
}
function takeUpDrum(dead) {
  const o = G.props && G.props.find(p => p.id === dead.drumOf && !p.gone); dead.drumOf = null; if (!o) return;
  const want = o.drumKind === 'blackshield' ? 'bs_w' : 'gob_w';
  const nw = alive(dead.side).filter(m => m.uid === want && !isDrummer(m) && edge(m, dead) <= 1).sort((a, b) => edge(a, dead) - edge(b, dead))[0];
  if (nw) { nw.drumOf = o.id; nw.crewRole = dead.crewRole; refigure(nw); log(`Take up the Drum: ${nm(nw)} takes the place of the fallen Drummer.`, dead.side); }
  else if (o.carried && !crewOf(o).length) { o.gone = 1; log(`${propName(o)[0].toUpperCase() + propName(o).slice(1)} falls silent for good.`, dead.side); }
}
/* Destroying the Drum: an enemy that touched it all turn and did nothing but move breaks it in the End Phase */
async function breakDrums() {
  const ids = fightingIds();
  for (const o of liveProps().filter(o => o.kind === 'drum' && !o.carried)) {
    const who = alive(other(o.owner)).find(m => touchProp(m, o) && canBurn(m, ids)); if (!who) continue;
    o.gone = 1; G.ver++; log(`${nm(who)} smashes ${propName(o)}.`, who.side);
    tray('End Phase · the Drum', [{ label: `${nm(who)} breaks the Drum`, side: who.side, dice: [], ok: true, res: 'destroyed' }]);
  }
}
function drumStart() { for (const o of liveProps().filter(o => o.kind === 'drum' && !o.carried)) o.start = crewOf(o).filter(c => touchProp(c, o)).map(c => c.id); }
/* a fight within 18″ of a Drum being played, with a Moria Goblin in it, may re-roll one Duel dice (not with a banner) */
function drumFor(f, side) {
  const ids = f[side].concat(f.sup[side]);
  return liveProps().some(o => o.kind === 'drum' && o.owner === side && drumPlaying(o) && ids.some(i => { const m = G.models[i]; return mGoblin(m) && Math.hypot(m.x - o.x, m.z - o.z) - m.r <= 18; }));
}
/* ---------- the Balrog ---------- */
async function andFlame() {
  for (const s of ['good', 'evil']) {
    const b = alive(s).find(m => flag(m, 'andFlame')); if (!b || G.sides[s].flameUsed || b.fx.transfix) continue;
    const near = alive(other(s)).filter(o => edge(b, o) <= 3 && !o.ablaze); if (!near.length) continue;
    let t = null;
    if (isAI(s)) t = window.AI && AI.flameTarget ? AI.flameTarget(b, near) : null;
    else {
      const r = await ask(`<h3>…and Flame</h3><p>Once per game the Balrog may wreathe itself in fire: one enemy within 3″ is Set Ablaze on a 2+. After that, <b>Shadow…</b> is lost and shots at the Balrog hit as normal.</p>
        <div class="choice">${near.map((o, i) => `<label><input type="radio" name="ft" value="${o.id}"${i ? '' : ' checked'}> <span>${esc(nm(o))}</span></label>`).join('')}</div>
        <div class="btnrow"><button class="seal" data-v="y">Set Ablaze</button><button data-v="n">Not yet</button></div>`, s);
      if (r.v === 'y') t = G.models[+r.vals.ft];
    }
    if (!t) continue;
    G.sides[s].flameUsed = 1;
    const r = d6(), ok = r >= 2;
    if (ok) t.ablaze = 1;
    log(`…and Flame: the Balrog bursts into fire and loses its Shadow. ${ok ? nm(t) + ' is Set Ablaze.' : nm(t) + ' escapes the flames.'}`, s);
    tray('Shoot Phase · …and Flame', [{ label: `${nm(t)} (2+)`, side: s, dice: [r], ok, res: ok ? 'Set Ablaze' : 'escapes' }]);
    G.ver++;
  }
}
async function burnAblaze() {
  for (const m of alive().filter(m => m.ablaze)) {
    const groups = [];
    await woundRoll({ str: 5, tgt: m, groups, label: `Ablaze: S5 → ${nm(m)}` });
    tray('End Phase · Ablaze', groups);
    if (!m.alive) log(`${nm(m)} burns.`, other(m.side));
  }
}
async function smother(m, forAI) {
  if (!m.ablaze) return;
  if (canActivate(m, forAI) && G.cur !== m.id) return flash(canActivate(m, forAI));
  if (m.st.moved) return flash(`${nm(m)} has already moved this turn.`);
  if (!await beginActivation(m)) return;
  m.ablaze = 0; m.prone = 1; m.st.moved = .001; m.st.noMove = 1; setProne(m); G.ver++;
  log(`${nm(m)} throws himself down and puts out the flames.`, m.side);
  finishActivation(m); afterAction();
}
/* fire on burning models */
const flameG = new THREE.Group(); scene.add(flameG); let flameSig = '';
const flameMat = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending });
const flameMat2 = new THREE.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending });
function updateFlames(now) {
  if (!G) { if (flameG.children.length) { while (flameG.children.length) flameG.remove(flameG.children[0]); flameSig = ''; } return; }
  const burning = G.models.filter(m => m.alive && (m.ablaze || (flag(m, 'andFlame') && G.sides[m.side] && G.sides[m.side].flameUsed)));
  const sig = burning.map(m => m.id).join(',');
  if (sig !== flameSig) {
    flameSig = sig; while (flameG.children.length) flameG.remove(flameG.children[0]);
    for (const m of burning) {
      const g = new THREE.Group(), big = flag(m, 'andFlame') ? 2.2 : 1;
      for (let i = 0; i < 7; i++) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(.08 * big, .38 * big, 6), i % 2 ? flameMat2 : flameMat);
        const a = i / 7 * Math.PI * 2; c.position.set(Math.sin(a) * m.r * .6, (.3 + (i % 3) * .25) * big, Math.cos(a) * m.r * .6); c.userData.ph = i * 1.7; g.add(c);
      }
      g.userData.mid = m.id; flameG.add(g);
    }
  }
  for (const g of flameG.children) {
    const m = G.models[g.userData.mid], o = objs[m.id]; if (!o) continue;
    g.position.copy(o.position); g.visible = o.visible && !reduce;
    for (const c of g.children) { const k = .75 + .35 * Math.sin(now * .012 + c.userData.ph); c.scale.set(1, k, 1); }
  }
}
/* ---------- the Watcher in the Water (no water features yet: From the Deep places it anywhere) ---------- */
function tentacleSpot(w, x, z) {
  if (Math.abs(x) > HALF - w.r || Math.abs(z) > HALF - w.r) return 'too close to the table edge';
  if (blockedAt(x, z, w)) return 'no room there';
  if (alive(other(w.side)).some(o => edge(o, { x, z, r: w.r }) <= 1 + 1e-6)) return 'within 1″ of an enemy';
  return '';
}
function riseWatcher(w, x, z) {
  w.x = x; w.z = z; w.alive = 1; w.reserve = 0; w.arrived = G.turn; w.st = {};
  const foe = alive(other(w.side)).sort((a, b) => cdist(a, w) - cdist(b, w))[0];
  if (foe) w.rot = Math.atan2(foe.x - x, foe.z - z);
  refigure(w); G.ver++;
  log(`From the Deep: ${nm(w)} rises out of the dark.`, w.side);
}
async function fromTheDeep() {
  for (const w of G.models.filter(m => m.reserve && flag(m, 'fromTheDeep'))) {
    const s = w.side;
    let call;
    if (isAI(s)) { const p = window.AI && AI.watcherSpot ? AI.watcherSpot(w) : null; call = !!p && (p.v > 1.5 || G.turn >= 3); }
    else call = (await ask(`<h3>From the Deep</h3><p>${esc(nm(w))} waits below. Call it now? On a 3+ it rises anywhere on the table, not within 1″ of an enemy. It cannot charge the turn it arrives.</p><div class="btnrow"><button class="seal" data-v="y">Call it</button><button data-v="n">Not yet</button></div>`, s)).v === 'y';
    if (!call) continue;
    const r = d6(), ok = r >= 3;
    tray(`Turn ${G.turn} · From the Deep`, [{ label: `${nm(w)} (3+)`, side: s, dice: [r], ok, res: ok ? 'rises' : 'stays below' }]);
    if (!ok) { log(`${nm(w)} stirs below but does not rise.`, s); continue; }
    if (isAI(s)) {
      const p = window.AI && AI.watcherSpot ? AI.watcherSpot(w) : null;
      if (p) riseWatcher(w, p.x, p.z);
      continue;
    }
    await new Promise(res => { G.placeW = { id: w.id, res }; refresh(); flash(`Click where ${nm(w)} rises: anywhere, but not within 1″ of an enemy.`); });
  }
}
/* ---------- Mercenary Ambush (Goblin Mercenaries, Army of Gundabad) ----------
   A Warband of only Goblin Mercenaries under their Captain may stay off the table (reserve) and arrive in or against a piece of terrain that is
   large enough for all of it. Which pieces are: woods (inside or touching), and ruins and rocks (in base contact; pieces close together count as one). */
function canAmbush(side, wb) {
  const ms = G.models.filter(m => m.side === side && m.wb === wb), rest = G.models.some(m => m.side === side && m.wb !== wb && !m.reserve && !m.engine);
  return rest && ms.length > 1 && ms.every(m => flag(m, 'ambush')) && ms.some(m => m.captain);
}
async function keepAmbush(side, wb) {
  if (isAI(side)) return true;
  return (await ask(`<h3>Mercenary Ambush</h3><p>Keep the Warband of ${esc(nm(capOf(side, wb)))} in reserve? From turn 2, at the end of your Activation Phase, the Captain takes an Intelligence Test to arrive in or behind a piece of terrain.</p><div class="btnrow"><button class="seal" data-v="y">Keep in reserve</button><button data-v="n">Deploy now</button></div>`, side)).v === 'y';
}
/* rectangles and circles that touch or nearly touch form one ruin or rocky outcrop */
function ambushPieces() {
  const solid = WALLS.map(w => ({ x0: w[0], z0: w[1], x1: w[2], z1: w[3], r: 0 })).concat(ROCKS.map(([x, z, r]) => ({ x0: x, z0: z, x1: x, z1: z, r }))), groups = [];
  const gap = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1)) - a.r - b.r;
  for (const s of solid) { const near = groups.filter(g => g.some(o => gap(o, s) <= 1.5)); for (const g of near) groups.splice(groups.indexOf(g), 1); groups.push([s].concat(...near)); }
  return AREAS.filter(a => a.kind === 'wood').map(a => ({ wood: a })).concat(groups.map(parts => ({ parts })));
}
function ambushCands(p, r) {
  const out = [], ring = (x, z, R) => { const n = Math.ceil(R * 2 * Math.PI / .2); for (let k = 0; k < n; k++) out.push({ x: x + Math.sin(k / n * Math.PI * 2) * R, z: z + Math.cos(k / n * Math.PI * 2) * R }); };
  if (p.wood) {
    const { x, z, r: R } = p.wood; ring(x, z, R + r + .01);
    for (let a = -R; a <= R; a += .3) for (let b = -R; b <= R; b += .3) if (Math.hypot(a, b) + r <= R) out.push({ x: x + a, z: z + b });
  } else for (const s of p.parts) {
    if (s.r) { ring(s.x0, s.z0, s.r + r + .01); continue; }
    const o = r + .06, x0 = s.x0 - o, x1 = s.x1 + o, z0 = s.z0 - o, z1 = s.z1 + o;
    // along the four faces; a base standing off a corner would not touch the wall
    for (let x = s.x0 - .2; x <= s.x1 + .2; x += .1) out.push({ x, z: z0 }, { x, z: z1 });
    for (let z = s.z0 - .2; z <= s.z1 + .2; z += .1) out.push({ x: x0, z }, { x: x1, z });
  }
  return out;
}
/* a place for every model of the Warband from these spots, the Captain first, as near to pt as possible; null when they do not all fit */
function ambushFit(ms, cands, pt) {
  const en = alive(other(ms[0].side)), probe = ms[0];
  const ok = cands.filter(c => !blockedAt(c.x, c.z, probe, 1) && !en.some(e => Math.hypot(c.x - e.x, c.z - e.z) - e.r - probe.r < (hasCZ(e) ? 1 : .06)))
    .map(c => Object.assign(c, { d: Math.hypot(c.x - pt.x, c.z - pt.z) })).sort((a, b) => a.d - b.d);
  const out = [];
  for (const c of ok) { if (out.length === ms.length) break; if (out.every(o => Math.hypot(o.x - c.x, o.z - c.z) >= 2 * probe.r + .01)) out.push(c); }
  return out.length === ms.length ? out : null;
}
/* Reinforcements (Rules Manual p.37): from a point on the table edge, the others within 3" of it, straight in up to their Move */
function ambushEdge(ms, pt) {
  const L = HALF, m = ms[0], dist = [L - pt.x, L + pt.x, L - pt.z, L + pt.z], k = dist.indexOf(Math.min(...dist)), cl = v => Math.max(-L + 3.5, Math.min(L - 3.5, v)), c = [];
  for (let u = -3; u <= 3; u += .25) for (let v = m.r + .01; v <= S(m).mv; v += .25) {
    const at = v => k < 2 ? { x: (k ? -1 : 1) * (L - v), z: cl(pt.z) + u } : { x: cl(pt.x) + u, z: (k === 2 ? 1 : -1) * (L - v) };
    let cost = 0, clear = true; for (let q = m.r + .01; q <= v; q += .25) { const p = at(q); if (terrainBlock(p.x, p.z, m.r, 1)) { clear = false; break; } cost += .25 * costMul(m, p.x, p.z); }
    if (clear && cost <= S(m).mv) c.push(at(v));
  }
  return ambushFit(ms, c, k < 2 ? { x: (k ? -1 : 1) * L, z: cl(pt.z) } : { x: cl(pt.x), z: (k === 2 ? 1 : -1) * L });
}
const ambushMen = cap => [cap].concat(G.models.filter(m => m.side === cap.side && m.wb === cap.wb && m.reserve && m !== cap));
/* the places a Warband could take now, one for each piece of terrain (or, if no piece will do, for points along the edges) nearest to pt */
function ambushPlans(ms, pt) {
  const plans = ambushPieces().map(p => ambushFit(ms, ambushCands(p, ms[0].r), pt)).filter(Boolean);
  if (plans.length) return plans;
  const L = HALF, pts = []; for (let a = -L + 4; a <= L - 4; a += 4) pts.push({ x: a, z: L }, { x: a, z: -L }, { x: L, z: a }, { x: -L, z: a });
  return pts.concat(pt).map(p => ambushEdge(ms, p)).filter(Boolean);
}
const planDist = (plan, pt) => Math.min(...plan.map(s => Math.hypot(s.x - pt.x, s.z - pt.z)));
function ambushArrive(ms, plan) {
  ms.forEach((m, i) => {
    m.x = plan[i].x; m.z = plan[i].z; m.alive = 1; m.reserve = 0; m.arrived = G.turn; m.st = { act: 2, noMove: 1, hcMoved: G.turn };   // it cannot move this turn, not even after a Heroic Combat
    const foe = nearestFoe(m); if (foe !== m) m.rot = Math.atan2(foe.x - m.x, foe.z - m.z);
    refigure(m);
  });
  G.ver++; log(`Mercenary Ambush: ${nm(ms[0])} and his Warband spring from hiding!`, ms[0].side); refresh();
}
async function mercenaryAmbush(side) {
  if (G.turn < 2) return;
  for (const cap of G.models.filter(m => m.side === side && m.reserve && m.captain && flag(m, 'ambush'))) {
    const ms = ambushMen(cap), foes = alive(other(side)), mid = foes[0] || { x: 0, z: 0 };
    if (!ambushPlans(ms, mid).length) { log(`Mercenary Ambush: there is no room for the Warband of ${nm(cap)} this turn.`, side); continue; }
    const groups = [], ok = intTest(cap, groups), by = ok ? side : other(side); tray(`Turn ${G.turn} · Mercenary Ambush`, groups);
    let plan = null, go;
    if (isAI(side)) {   // the piece of terrain nearest to an enemy; it waits for a good one until turn 4
      for (const e of foes) for (const p of ambushPlans(ms, e)) { const d = planDist(p, e); if (!plan || d < plan.d) plan = Object.assign(p, { d }); }
      if (!plan) plan = Object.assign(ambushPlans(ms, mid)[0], { d: 99 });
    }
    if (isAI(by)) go = ok && plan && (plan.d <= 8 || G.turn >= 4);
    else go = (await ask(`<h3>Mercenary Ambush</h3><p>${ok ? `${esc(nm(cap))} passed his Intelligence Test: do his Goblins arrive now? You then click the place.` : `${esc(nm(cap))} failed his Intelligence Test, so <b class="${by}">${SIDE[by].naam}</b> decides: do the Goblin Mercenaries arrive now?`}</p><div class="btnrow"><button ${ok ? 'class="seal"' : ''} data-v="y">They arrive</button><button ${ok ? '' : 'class="seal"'} data-v="n">Not yet</button></div>`, by)).v === 'y';
    if (!go) { log(`The Goblin Mercenaries stay hidden (${ok ? 'test passed' : 'test failed'}).`, side); continue; }
    if (isAI(side)) { ambushArrive(ms, plan); continue; }
    await new Promise(res => { G.placeW = { id: cap.id, res, ambush: 1 }; refresh(); flash('Click a wood, ruin or rock: the Warband is placed there, as near to your click as it can.'); });
  }
}
function clickAmbush(cap, pt) {
  const ms = ambushMen(cap), best = ambushPlans(ms, pt).sort((a, b) => planDist(a, pt) - planDist(b, pt))[0];
  if (!best || planDist(best, pt) > 4) return flash('Not there: no terrain large enough for the whole Warband within 4″ of that spot, outside enemy Control Zones.');
  const res = G.placeW.res; G.placeW = null; ambushArrive(ms, best); if (res) res();
}
function clickWatcher(pt) {
  if (G.placeW.ambush) return clickAmbush(G.models[G.placeW.id], pt);
  const w = G.models[G.placeW.id], why = tentacleSpot(w, pt.x, pt.z);
  if (why) return flash(`Not there: ${why}.`);
  const res = G.placeW.res; G.placeW = null; riseWatcher(w, pt.x, pt.z); refresh(); if (res) res();
}
/* a model hit by the Fiery Lash or Grasping Tentacles (and not slain) is dragged into base contact */
function dragTo(t, m) {
  if (!t.alive || touching(t, m)) return;
  if (flag(t, 'immovable')) { log(`${nm(t)} is an Immovable Object and cannot be dragged.`, t.side); return; }
  const L = cdist(t, m) || 1, bx = (t.x - m.x) / L, bz = (t.z - m.z) / L, d = m.r + t.r + .02, x0 = t.x, z0 = t.z;
  for (let k = 0; k < 48; k++) {
    const a = (k % 2 ? 1 : -1) * Math.ceil((k % 24) / 2) * .26, ca = Math.cos(a), sa = Math.sin(a);
    const x = m.x + (bx * ca - bz * sa) * d, z = m.z + (bx * sa + bz * ca) * d;
    if (endBlocked(t, x, z, m)) continue;
    if (k < 24 && alive(m.side).some(o => o !== m && Math.hypot(o.x - x, o.z - z) - o.r - t.r <= .1)) continue;
    t.x = x; t.z = z; animPath(t, [[x0, z0], [x, z]]); G.ver++;
    log(`${nm(t)} is dragged into contact with ${nm(m)}.`, m.side); return;
  }
}
/* Shaman powers that need the board */
function inRuins(m) {
  const near = (list, r) => list.some(w => m.x > w[0] - r && m.x < w[2] + r && m.z > w[1] - r && m.z < w[3] + r);
  return near(WALLS, m.r + 1) || near(LOWWALLS, m.r + 1) || ROCKS.some(([x, z, rr]) => Math.hypot(m.x - x, m.z - z) <= rr + m.r + 1);
}
/* knocked Prone by a Magical Power or special rule: a Cavalry model is Knocked Flying, so its rider takes a Strength 3 hit (Thrown Rider Table) */
async function knockOver(o, groups, src) {
  knockDown(o); await flushThrown(groups);
}
async function tremorLine(m, groups) {
  const foe = alive(other(m.side)).sort((a, b) => cdist(a, m) - cdist(b, m))[0]; if (!foe) return;
  const n = d3() + 3, L = cdist(foe, m) || 1, dx = (foe.x - m.x) / L, dz = (foe.z - m.z) / L;
  groups.push({ label: 'Tremor: D3+3″', side: m.side, dice: [n - 3], ok: true, res: `${n}″ towards ${nm(foe)}` });
  const ax = m.x + dx * m.r, az = m.z + dz * m.r, bx = ax + dx * n, bz = az + dz * n;
  const under = new Set();
  for (const o of alive()) {
    if (o === m) continue;
    const t = Math.max(0, Math.min(1, ((o.x - ax) * (bx - ax) + (o.z - az) * (bz - az)) / (n * n)));
    if (Math.hypot(o.x - (ax + (bx - ax) * t), o.z - (az + (bz - az) * t)) <= o.r + .05) under.add(o);
  }
  for (const o of [...under]) for (const q of alive()) if (q !== m && q.side !== o.side && touching(q, o)) under.add(q);
  for (const o of under) { if (flag(o, 'fly')) continue; await woundRoll({ src: m, str: 4, tgt: o, groups, label: `Tremor S4 → ${nm(o)}` }); if (o.alive) await knockOver(o, groups, m); }
  log(`The ground splits for ${fmt(n)}: ${under.size} model${under.size === 1 ? '' : 's'} thrown down.`, m.side);
}
/* ================= Lothlórien: Enchanting Song (Wood Elf Sentinel) ================= */
const SONGS = { hymn: ['Hymn of Elbereth', 'A friend within 12″ automatically passes every Courage Test until the End Phase.'], lay: ['Lay of Gondolin', 'This Sentinel and all friends within 3″ gain Terror until the End Phase.'], madrigal: ['Eldamar Madrigal', 'An enemy within 12″ that is not in combat takes an Intelligence Test; if it fails, you move it (it may not charge) and it cannot act later this turn.'] };
const canSing = m => flag(m, 'song') && !m.st.sang && m.alive && !m.fx.transfix && G.phase === 'move' && m.side === G.active && (!canActivate(m) || G.cur === m.id);
async function songMenu(m) {
  if (!canSing(m)) return flash('This Sentinel cannot sing now.');
  const r = await ask(`<h3>Enchanting Song – ${esc(nm(m))}</h3><div class="choice">${Object.entries(SONGS).map(([k, [n, t]]) => `<label><input type="radio" name="song" value="${k}"> <span><b>${n}</b><br><small>${esc(t)}</small></span></label>`).join('')}</div>
    <div class="btnrow"><button class="seal" data-v="ok">Sing</button><button data-v="x">Cancel</button></div>`, m.side);
  if (r.v !== 'ok') return;
  const ch = document.querySelector('#box input[name=song]:checked'), k = ch ? ch.value : r.vals && r.vals.song;
  if (!k) return flash('Choose a song.');
  if (!await beginActivation(m)) return;
  if (k === 'lay') return singSong(m, 'lay', m);
  G.pick = { caster: m.id, key: 'song_' + k, rng: 12, friend: k === 'hymn' };
  refresh();
}
/* ================= Moria, Dragons of the North, Desolator of the North ================= */
/* Protect the Nest: one Nest Marker for each Cave Drake, placed by its player (here during deployment) anywhere on the table */
function placeNests() {
  for (const d of G.models.filter(m => flag(m, 'nest'))) {
    const sg = edgeSg(d.side), r = .5;
    for (let k = 0; k < 60; k++) {
      const a = (k % 12) / 12 * Math.PI * 2, dd = d.r + 3 + Math.floor(k / 12) * .8, x = d.x + Math.sin(a) * dd * .6, z = d.z - sg * dd + Math.cos(a) * dd * .3;
      if (Math.abs(x) > HALF - r || Math.abs(z) > HALF - r || terrainBlock(x, z, r)) continue;
      if (G.models.some(o => Math.hypot(o.x - x, o.z - z) < o.r + r + .05) || G.props.some(p => Math.hypot(p.x - x, p.z - z) < p.r + r + .05)) continue;
      G.props.push({ id: 500 + G.props.length, kind: 'nest', owner: d.side, x, z, r }); break;
    }
  }
}
function moveNest(o, x, z) {
  if (Math.abs(x) > HALF - o.r || Math.abs(z) > HALF - o.r || terrainBlock(x, z, o.r)) { refresh(); return flash('There is no room for the Nest there.'); }
  if (G.models.some(m => m.alive && Math.hypot(m.x - x, m.z - z) < m.r + o.r + .02)) { refresh(); return flash('The Nest cannot go under a model.'); }
  o.x = x; o.z = z; G.ver++; refresh(); flash('The Nest is set down.');
}
/* "I will not part with a single coin!": after deployment Smaug's enemy hands out three Gold Markers */
const goldOf = m => liveProps().find(o => o.kind === 'gold' && o.carrier === m.id);
const smaugSide = () => ['good', 'evil'].find(s => G.sides[s] && G.sides[s].key === 'DS');
async function goldSetup() {
  const ds = smaugSide(); if (!ds || G.goldDone) return;
  G.goldDone = 1;
  const foe = other(ds), pool = alive(foe), n = Math.min(3, pool.length); if (!n) return;
  let ids;
  if (isAI(foe)) ids = window.AI && AI.goldBearers ? AI.goldBearers(pool, n) : pool.slice(0, n).map(m => m.id);
  else {
    for (;;) {
      const r = await ask(`<h3>“I will not part with a single coin!”</h3><p>Give a Gold Marker to ${n} different model${n > 1 ? 's' : ''} of your army. Smaug must charge a model carrying gold whenever he can, and he reclaims the gold by slaying its bearer in Combat. If any gold is still carried by your models at the end, you score 2 Victory Points; if Smaug reclaims all three, he scores 2.</p>
        <div class="choice">${pool.map((m, i) => `<label><input type="checkbox" name="g${m.id}"${i < n ? ' checked' : ''}> <span>${esc(nm(m))}</span></label>`).join('')}</div>
        <div class="btnrow"><button class="seal" data-v="ok">Hand out the gold</button></div>`, foe);
      ids = pool.filter(m => r.vals['g' + m.id]).map(m => m.id);
      if (ids.length === n) break;
      flash(`Choose exactly ${n} models.`);
    }
  }
  for (const id of ids.slice(0, n)) { const m = G.models[id]; G.props.push({ id: 600 + G.props.length, kind: 'gold', owner: foe, carrier: m.id, x: m.x, z: m.z, r: .5 }); }
  G.sides[ds].goldBack = 0;
  log(`Gold Markers are given to ${ids.map(i => nm(G.models[i])).join(', ')}.`, foe);
  G.ver++; refresh();
}
/* a bearer slain in Combat by Smaug in base contact gives the gold back to him; slain any other way, the gold drops where he stood */
function goldDeath(t, src) {
  const o = goldOf(t); if (!o) return;
  if (src && flag(src, 'smaug') && G.phase === 'fight' && touching(src, t)) return reclaimGold(o, src);
  o.carrier = null; o.x = t.x; o.z = t.z; G.ver++;
  log(`${nm(t)} drops a Gold Marker.`, t.side);
}
function reclaimGold(o, sm) {
  o.carrier = null; o.gone = 1; o.reclaimed = 1; G.sides[sm.side].goldBack = (G.sides[sm.side].goldBack || 0) + 1; G.ver++;
  log(`${nm(sm)} reclaims his gold (${G.sides[sm.side].goldBack} of 3).`, sm.side);
}
/* a model moving into base contact with a dropped Gold Marker picks it up (Cavalry must dismount, so cannot); Smaug reclaims it */
function goldPickup(m, pts) {
  if (!m.alive || m.st.ringDrag) return;
  for (const o of liveProps().filter(o => o.kind === 'gold' && o.carrier == null)) {
    const near = (x, z) => Math.hypot(x - o.x, z - o.z) - o.r - m.r <= .12;
    let hit = near(m.x, m.z);
    for (let i = 1; !hit && pts && i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .2)); for (let k = 0; k <= n && !hit; k++) hit = near(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n); }
    if (!hit) continue;
    if (flag(m, 'smaug')) { reclaimGold(o, m); continue; }
    if (m.side !== o.owner || isCav(m) || goldOf(m)) continue;
    o.carrier = m.id; G.ver++; log(`${nm(m)} picks up a Gold Marker.`, m.side);
  }
}
/* Lust for Gold: when Smaug moves he must charge a model carrying gold if he can */
function lustTargets(m) {
  if (cried(m)) return [];
  if (!flag(m, 'smaug') || G.sides[m.side].key !== 'DS') return [];
  return liveProps().filter(o => o.kind === 'gold' && o.carrier != null).map(o => G.models[o.carrier])
    .filter(e => e && e.alive && e.side !== m.side && !touching(m, e) && !e.ringOn && canSee(m, e) && chargeSpot(m, e));
}
function goldVP(vp, rows) {
  const add = (s, n, t) => { n = Math.min(n, 20 - vp[s]); if (n > 0) { vp[s] += n; rows[s].push([t, n]); } };
  const ds = smaugSide();
  if (ds && G.goldDone) {
    const gold = (G.props || []).filter(o => o.kind === 'gold');
    if (gold.length && gold.every(o => o.reclaimed)) add(ds, 2, 'Smaug reclaimed all his gold');
    if (gold.some(o => !o.gone && o.carrier != null && G.models[o.carrier].alive)) add(other(ds), 2, 'still carrying Smaug’s gold');
  }
  for (const s of ['good', 'evil']) if (G.sides[s].key === 'DN') { const rich = G.models.filter(m => m.side === s && m.alive && (m.gold || 0) >= 6).length; if (rich) add(s, rich, `${rich} model${rich > 1 ? 's' : ''} with 6 or more gold`); }
}
/* Durbûrz's Will: once per game, at the start of his Activation, instead of moving */
const canWill = m => !!(G && m.alive && flag(m, 'durburz') && G.sides[m.side].key === 'MO' && !G.sides[m.side].will && G.phase === 'move' && m.side === G.active && !m.st.act && !canActivate(m));
async function durburzWill(m) {
  if (!canWill(m)) return;
  if (!await beginActivation(m)) return;
  G.sides[m.side].will = 1; G.fx.durburz = m.side; m.st.moved = .001; m.st.noMove = 1;
  log(`Durbûrz’s Will: ${nm(m)} stays where he is and drives his Goblins on: +2 Move for every Moria Goblin this turn, and those within 6″ of him fear no Terror when they charge.`, m.side);
  G.ver++; finishActivation(m); afterAction();
}
/* Callous Leadership: once per game, at the start of a Fight Phase */
async function callousLeadership() {
  for (const s of ['good', 'evil']) {
    const d = alive(s).find(m => flag(m, 'callous')); if (!d || G.sides[s].callous) continue;
    const near = alive(s).filter(o => kwHas(o, 'Goblin') && (o === d || edge(o, d) <= 6));
    if (!G.fights.some(f => f[s].some(i => near.includes(G.models[i])) || f.sup[s].some(i => near.includes(G.models[i])))) continue;
    let use;
    if (isAI(s)) use = window.AI && AI.callous ? AI.callous(d, near) : false;
    else use = (await ask(`<h3>Callous Leadership</h3><p>Once per game: friendly Goblins within 6″ of ${esc(nm(d).split(',')[0])} gain +1 To Wound with their Strikes until the End Phase, but every other Goblin among them that loses its Duel rolls a D6 after the Strikes and suffers a Wound on a 1.</p>
      <div class="btnrow"><button class="seal" data-v="y">Use it now</button><button data-v="n">Not this turn</button></div>`, s)).v === 'y';
    if (!use) continue;
    G.sides[s].callous = 1;
    for (const o of near) { o.fx.callous = 1; if (o !== d) o.fx.callousRisk = 1; }
    log(`Callous Leadership: ${nm(d)} drives ${near.length} Goblin${near.length > 1 ? 's' : ''} on with the whip: +1 To Wound this turn.`, s);
    G.ver++;
  }
}
/* In Defence of the King (Húrin, Minas Tirith): within 3" of a Gondor General, Húrin passes his Courage Tests and re-rolls a natural 1 To Wound */
const hurinGuarded = m => { if (m.uid !== 'hurin' || !m.alive) return false; const gen = G.models[G.sides[m.side].general]; return !!gen && gen.alive && kwHas(gen, 'Gondor') && edge(m, gen) <= 3 + 1e-6; };
/* Boldest of the Bold (Cirion, Minas Tirith): against Blades of the Dead he treats his Courage as 4 rather than 6 */
const bolCourage = m => flag(m, 'boldest') ? Math.min(S(m).c, 4) : S(m).c;
/* Resolute Fighter (Ingold, Minas Tirith): Ingold and friendly Gondor Warriors within 3" of him do not Back Away when they lose a Duel */
function resoluteFighter(l) {
  if (!l.alive || G.sides[l.side].key !== 'MT') return false;
  const ing = alive(l.side).find(o => o.uid === 'ingold');
  if (!ing || edge(ing, l) > 3 + 1e-6) return false;
  return l === ing || (!isHero(l) && kwHas(l, 'Gondor'));
}
/* Back Away (Rules Manual, Fight Phase): a model that loses a Duel moves a full 1" in a straight line, in any
   direction. It may cross enemy Control Zones, but it may not end in base contact with an enemy, nor cross
   another model, impassable terrain, an obstacle it would have to jump or climb, or the board edge.
   A friendly model that is not Engaged (a supporter, say) may Make Way: it steps aside the least it must to let
   the loser through, and it cannot push anyone else to do so. If no line is open the model is Trapped.
   Returns { x, z, mw: [{ id, x, z }] } (mw: the friends that Make Way and where they go), or null if Trapped. */
const BACK = 1;
function backDirs(l, winners) {
  const foes = alive(other(l.side)).filter(e => touching(e, l)), from = foes.length ? foes : winners;
  const cx = from.reduce((a, m) => a + m.x, 0) / from.length, cz = from.reduce((a, m) => a + m.z, 0) / from.length;
  let dx = l.x - cx, dz = l.z - cz; const L = Math.hypot(dx, dz);
  const base = L < .01 ? 0 : Math.atan2(dx / L, dz / L), out = [0];
  for (let k = 1; k <= 18; k++) out.push(k * Math.PI / 18, -k * Math.PI / 18);   // straight back first, then turning further aside, every 10°
  return out.slice(0, 36).map(da => base + da);
}
// the models that stand in the way of a straight move from (x0, z0) to (x1, z1) by a model of radius r
function inTheWay(m, x0, z0, x1, z1, r, skip) {
  const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1;
  return G.models.filter(o => o.alive && o !== m && !(skip && skip.has(o)) && (() => {
    const t = Math.max(0, Math.min(1, ((o.x - x0) * dx + (o.z - z0) * dz) / L2));
    return Math.hypot(o.x - (x0 + dx * t), o.z - (z0 + dz * t)) < o.r + r - .02;
  })());
}
// is the straight line clear of terrain, the board edge and objective markers (models are checked apart)?
function backLineOk(m, x0, z0, x1, z1) {
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / .02));   // fine steps: a wall band under 0.1" must not be stepped over
  for (let i = 1; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n;
    const r = blockedAt(x, z, m, 1); if (r && r !== 'another model') return false;   // models are checked apart (they may Make Way)
  }
  return true;
}
const clearOfFoes = (m, x, z) => !alive(other(m.side)).some(e => !kin(m, e) && Math.hypot(x - e.x, z - e.z) - e.r - m.r <= .06);
// where a friend standing in the way can step to, the least distance it must, so the loser's line is open
/* Make Way (Rules Manual p.51): up to 1", also when Prone; not when Engaged or kept from moving. Barge: up to the full 3" */
const canMakeWay = o => !engaged(o) && o.on == null && !o.engine && !flag(o, 'warBeast') && !o.fx.transfix && !o.paralysed && !o.st.knocked;
function makeWaySpot(o, l, x1, z1, taken, max = 1) {
  const dx = x1 - l.x, dz = z1 - l.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const dirs = [[-uz, ux], [uz, -ux], [ux, uz]];
  for (let k = 0; k < 8; k++) dirs.push([Math.sin(k * Math.PI / 4), Math.cos(k * Math.PI / 4)]);
  for (let d = .05; d <= max + .001; d += .05) {
    for (const [ax, az] of dirs) {
      const x = o.x + ax * d, z = o.z + az * d;
      const t = Math.max(0, Math.min(1, ((x - l.x) * dx + (z - l.z) * dz) / (L * L)));
      if (Math.hypot(x - (l.x + dx * t), z - (l.z + dz * t)) < o.r + l.r - .02) continue;   // still in the way
      if (!clearOfFoes(o, x, z) || !backLineOk(o, o.x, o.z, x, z)) continue;
      if (G.models.some(p => p.alive && p !== o && p !== l && Math.hypot(x - p.x, z - p.z) < p.r + o.r - .02)) continue;   // no pushing a third model
      if (taken.some(t => Math.hypot(x - t.x, z - t.z) < t.r + o.r - .02)) continue;
      if (inTheWay(o, o.x, o.z, x, z, o.r, new Set([l])).length) continue;
      return { id: o.id, x, z, r: o.r, d };
    }
  }
  return null;
}
/* every legal Back Away for a loser: a straight line that is free, or one where friends Make Way (straight back first) */
function backAwayAll(l, winners, opts = {}, stop = false) {
  if (l.prone) return [];
  const dirs = backDirs(l, winners), out = [];
  const free = (o) => o.side === l.side && canMakeWay(o) && !(opts.noMakeWay);
  for (const a of dirs) {
    const x = l.x + Math.sin(a) * BACK, z = l.z + Math.cos(a) * BACK;
    if (!clearOfFoes(l, x, z) || !backLineOk(l, l.x, l.z, x, z)) continue;
    const way = inTheWay(l, l.x, l.z, x, z, l.r, null);
    if (!way.length) { out.push({ x, z, mw: [] }); if (stop) break; continue; }
    if (stop && out.length) continue;   // the first Make Way option is enough for the NPC's own choice
    if (!way.every(free)) continue;   // only friends that are not Engaged can Make Way
    // one friend may Make Way; Phalanx (an Infantry loser): up to two friends with Phalanx
    if (way.length > 1 && !(way.length === 2 && flag(l, 'phalanx') && !isCav(l) && way.every(o => flag(o, 'phalanx')))) continue;
    const mw = [];
    for (const o of way) { const sp = makeWaySpot(o, l, x, z, mw); if (!sp) break; mw.push(sp); }
    if (mw.length === way.length) out.push({ x, z, mw: mw.map(({ id, x, z }) => ({ id, x, z })) });
  }
  return out;
}
function backAwaySpot(l, winners, opts = {}) {
  const all = backAwayAll(l, winners, opts, true);
  return all.find(c => !c.mw.length) || all[0] || null;
}
/* the losing player moves the model by hand (Rules Manual p.33-35): a click on one of the gold marks, the legal 1″ lines. The NPC keeps its own choice. No legal line = Trapped, no question. */
function pickBackAway(l, winners, opts = {}) {
  const def = backAwaySpot(l, winners, opts);
  if (isAI(l.side) || window.WT_TEST_BACKAWAY === 'auto') return Promise.resolve(def);
  const all = backAwayAll(l, winners, opts);
  if (!all.length) return Promise.resolve(null);
  // a Make Way is always optional (Rules Manual p.35): when no straight line is free and a friend must step aside, the player
  // may decline and let the model be Trapped
  const askMW = all.every(c => c.mw.length) && !opts.noMakeWay;
  const decide = askMW ? ask(`<h3>Make Way?</h3><p class="sub">${esc(nm(l))} has no free line to Back Away. A friend may Make Way to open one, which is optional.</p><div class="btnrow col"><button data-v="y">Let a friend Make Way</button><button class="seal" data-v="n">Stay put: ${esc(nm(l))} is Trapped</button></div>`, l.side) : Promise.resolve({ v: 'y' });
  return decide.then(r => r.v === 'n' ? null : new Promise(res => {
    G.backPick = { id: l.id, all, res, base: backDirs(l, winners)[0], name: nm(l) };
    syncBackPick(); netSnapSoon();
    $('modal').hidden = true;   // the board must be clickable: the Duel box is shut for the move
    select(l.id);
  }));
}
/* a loser with no line open, whose only way out is over the edge of a drop: where it lands and how far it falls, or null */
function dropSpot(l, winners) {
  if (l.prone) return null;
  for (const a of backDirs(l, winners)) {
    const x = l.x + Math.sin(a) * BACK, z = l.z + Math.cos(a) * BACK;
    if (!clearOfFoes(l, x, z) || inTheWay(l, l.x, l.z, x, z, l.r, null).length) continue;
    let overEdge = false, clear = true;
    for (let i = 1; i <= 10 && clear; i++) {
      const r = blockedAt(l.x + (x - l.x) * i / 10, l.z + (z - l.z) * i / 10, l, 1);
      if (r === 'ledge' || r === 'the edge of the ledge') overEdge = true; else if (r) clear = false;
    }
    if (!clear || !overEdge || blockedAt(x, z, l, 0, null, true)) continue;
    const drop = heightAt(l.x, l.z) - heightAt(x, z);
    if (drop > 0) return { x, z, drop };
  }
  return null;
}
/* move a model that Backs Away (and the friends that Make Way for it) */
function doBackAway(l, sp, notes) {
  for (const w of sp.mw || []) {
    const o = G.models[w.id], x0 = o.x, z0 = o.z; o.x = w.x; o.z = w.z; animPath(o, [[x0, z0], [o.x, o.z]]);
    if (notes) notes.push(`${nm(o)} Makes Way for ${nm(l)}.`);
  }
  const x0 = l.x, z0 = l.z; l.x = sp.x; l.z = sp.z; animPath(l, [[x0, z0], [l.x, l.z]]);
  // the Log is shared online, so both players see where each model went after a Duel
  log(`${nm(l)} backs away${sp.mw && sp.mw.length ? ' (' + sp.mw.map(w => nm(G.models[w.id])).join(', ') + ' make way)' : ''}.`, l.side);
}
/* "We cannot get out, they are coming.": Moria Goblins fighting an enemy that would be Trapped gain +1 Fight */
function cannotGetOut(f) {
  const out = new Set();
  for (const side of ['good', 'evil']) {
    if (G.sides[side].key !== 'MO') continue;
    const mine = f[side].map(i => G.models[i]).filter(m => m.alive), foes = f[other(side)].map(i => G.models[i]).filter(m => m.alive);
    const B = barrierOf(f); if (B && B.safe && B.d.side !== side) continue;   // a defender does not have to Back Away
    for (const g of mine.filter(mGoblin)) if (foes.some(e => touching(e, g) && !flag(e, 'immovable') && (e.prone || !backAwaySpot(e, mine)))) out.add(g.id);
  }
  return out;
}
/* Warg Marauder: a Goblin falls; the owner chooses which (the NPC keeps the shield Goblin longest) */
async function marauderLoss(t) {
  const g = t.gob; let k = g.bows ? 'bow' : 'sh';
  if (g.sh && g.bows && !isAI(t.side)) k = (await ask(`<h3>${esc(nm(t))}</h3><p>A Goblin falls from the Warg. Which one?</p><div class="btnrow"><button data-v="bow">A Goblin with a bow (${g.bows} left)</button><button data-v="sh">The Goblin with the shield (+1 Defence)</button></div>`, t.side)).v === 'sh' ? 'sh' : 'bow';
  if (k === 'sh') g.sh = 0; else g.bows--;
  log(`${nm(t)}: the Goblin with ${k === 'sh' ? 'the shield' : 'a bow'} falls (${t.w} left on the Warg).`, t.side);
  G.ver++;
}
/* the Warg is slain: every Goblin still riding dismounts as a Goblin Warrior and rolls on the Thrown Rider chart */
/* the Goblins of a Warg Marauder on foot; at: where the first one is put when they dismount */
/* ---------- Passengers (Rules Manual p.135) ----------
   Pippin with Gandalf, Merry with Éowyn, Gimli with Legolas. While he rides, the Passenger is a part of the rider's model (m.pass) and the rider may spend his Might, Will
   and Fate; the points spent first are counted as the Passenger's. He counts as a model of his own. Hits on the rider strike him on a 1-3. When the
   rider Dismounts, is slain or loses his Mount, the Passenger becomes a model of his own. */
const passOn = m => m.pass && isCav(m) ? m.pass : null;
const passD = p => UNITS[p.uid].stats[4] + (p.uid === 'merry' ? 1 : 0);   // Merry has a shield
const passLeft = (m, k) => Math.max(0, Math.min(m.pass[k], (m[k] || 0) - m.pass.own[k]));
/* a model that starts the game as a Passenger (Gimli): it waits off the table (reserve) until the rider sets it down */
function seatPassenger(m, n) {
  m.pass = { uid: n.uid, mid: n.id, w: n.w, M: n.M, W: n.W, F: n.F, own: { M: m.M, W: m.W, F: m.F } };
  m.M += n.M; m.W += n.W; m.F += n.F; m.F0 = m.F; n.alive = 0; n.reserve = 1; n.captain = 0; refigure(m);
  const wb = n.wb; for (const o of G.models) if (o.side === m.side && o.wb === wb) o.wb = m.wb;   // his followers deploy round the horse he rides on
}
function takePassenger(m) {
  const p = m.pass, left = { M: passLeft(m, 'M'), W: passLeft(m, 'W'), F: passLeft(m, 'F') };
  for (const k of ['M', 'W', 'F']) m[k] -= left[k];
  m.pass = null; delete m.gear[p.uid];
  return Object.assign({}, p, left);
}
/* the Passenger gets down (or is thrown): a model of his own, next to where the Mount stands */
function passengerOff(m) {
  const cx = m.x, cz = m.z, R = m.r, p = takePassenger(m), n = p.mid != null ? G.models[p.mid] : makeModel(m.side, p.uid, m.wb, p.uid === 'merry' ? [UNITS.merry.opts.find(o => o.id === 'sh')] : []);
  n.w = p.w; n.M = p.M; n.W = p.W; n.F = p.F; if (p.mid != null) { n.alive = 1; n.reserve = 0; n.st = {}; } else n.tier = 'independent'; n.rot = m.rot; n.x = cx + 30; n.z = cz;
  spot: for (let ring = 0; ring < 6; ring++) for (let k = 0; k < 24; k++) { const d = R + n.r + .02 + ring * .8, a = k / 24 * Math.PI * 2, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; if (!blockedAt(x, z, n, 1) && clearOfFoes(n, x, z)) { n.x = x; n.z = z; break spot; } }
  refigure(n); if (m.alive) refigure(m); G.ver++;
  return n;
}
/* a Wound on a Passenger: his own Fate Points first */
async function woundPassenger(t, src, groups, opt) {
  const p = t.pass, who = UNITS[p.uid].name;
  while (passLeft(t, 'F') > 0) {
    if (!(await askFate(t, 'hero'))) break;
    t.F--; const f = d6(), ok = f >= 4; groups.push({ label: `Fate ${who}`, side: t.side, dice: [f], ok, res: ok ? 'saved' : 'failed' });
    if (ok) { log(`${who} escapes a Wound thanks to Fate.`, t.side); return; }
  }
  p.w = opt.slay || opt.morgul ? 0 : p.w - 1;
  if (p.w > 0) return log(`${who} is wounded (${p.w} left).`, t.side);
  takePassenger(t); if (p.mid != null) { G.models[p.mid].reserve = 0; G.models[p.mid].w = 0; } else G.sides[t.side].passLost = (G.sides[t.side].passLost || 0) + 1;
  if (src) src.kills++;
  log(`${who} is slain in the saddle behind ${nm(t)}.`, t.side); refigure(t); G.ver++;
}
/* a Passenger who gets down may Move no further this phase; Gimli ("Legolas & Gimli") may Activate as normal once Legolas has finished */
function setDown(n, m) { n.st.dismounted = 1; if (n.uid === 'gimli') n.st.after = m.id; else n.st.act = 2; }
/* "Back on your horses" (Road to Helm's Deep): at the end of an Infantry Hero's Move (not Gimli's), a friendly Cavalry Warrior in base contact who is not
   Engaged may give the Hero his horse. They change places; the Hero rides a standard horse. */
const horseOffers = m => armyOf(m) !== 'RH' || !isHero(m) || !m.alive || isCav(m) || m.uid === 'gimli' || m.prone || !m.st.moved && !m.st.walked ? []
  : alive(m.side).filter(o => o !== m && isCav(o) && !isHero(o) && !engaged(o) && touching(m, o));
function takeHorse(m, o) {
  const at = { x: o.x, z: o.z, rot: o.rot };
  m.mount = { key: 'horse', w: o.mount.w, alive: 1, F: 0 }; o.mount = null; delete o.gear.lance;
  Object.assign(o, { x: m.x, z: m.z, rot: m.rot }); Object.assign(m, at);
  for (const q of [m, o]) { sizeModel(q); refigure(q); snap(q); }
  undo.length = 0; G.ver++; log(`${nm(o)} gives ${nm(m)} his horse.`, m.side);
}
function marauderSplit(t, at) {
  const g = t.gob, kit = [], cx = t.x, cz = t.z; t.gob = null;
  if (g.sh) kit.push('sh'); for (let i = 0; i < g.bows; i++) kit.push('bow');
  t.uid = 'gob_w'; t.mount = null; t.w = t.wMax = 1; t.gear = kit[0] === 'sh' ? { shield: 1 } : { missile: 'orcbow' }; sizeModel(t); refigure(t);
  if (at) { t.x = at.x; t.z = at.z; }   // dismounting: placed beside the Warg
  const riders = [t];
  for (const opt of kit.slice(1)) {
    const n = makeModel(t.side, 'gob_w', t.wb, [UNITS.gob_w.opts.find(o => o.id === opt)], { fromMarauder: t.id });
    n.x = t.x + 30; n.z = t.z;
    spot: for (let ring = 0; ring < 4; ring++) for (let k = 0; k < 16; k++) { const d = t.r + n.r + .05 + ring * 1.05, ang = k / 16 * Math.PI * 2 + ring * .2, x = cx + Math.sin(ang) * d, z = cz + Math.cos(ang) * d; if (!blockedAt(x, z, n, 1) && (!at || clearOfFoes(n, x, z))) { n.x = x; n.z = z; break spot; } }
    n.rot = t.rot;
    G.sides[t.side].start++; refigure(n); riders.push(n);
  }
  return riders;
}
async function marauderThrown(t, groups) {
  const riders = marauderSplit(t);
  log(`The Warg Marauder’s Warg is slain: ${riders.length} Goblin${riders.length > 1 ? 's' : ''} tumble${riders.length > 1 ? '' : 's'} to the ground.`, t.side);
  for (const m of riders) {
    const r = d6();
    if (r === 1) { groups.push({ label: `Thrown Rider ${nm(m)}`, side: m.side, dice: [r], ok: false, res: 'Knocked Flying' }); m.prone = 1; m.st.knocked = 1; setProne(m); await woundRoll({ str: 3, tgt: m, groups, label: 'Fall S3' }); }
    else if (r < 6) { groups.push({ label: `Thrown Rider ${nm(m)}`, side: m.side, dice: [r], ok: false, res: 'cannot act this turn' }); m.st.knocked = 1; }
    else groups.push({ label: `Thrown Rider ${nm(m)}`, side: m.side, dice: [r], ok: true, res: 'leaps into action' });
  }
  G.ver++;
}
/* Death-touch (Ashrak): a model wounding him, or wounded by him, in Combat is Paralysed on a 4+ */
async function deathTouch(m, groups) {
  if (!m.alive || m.paralysed) return;
  const r = d6(), ok = r >= 4;
  groups.push({ label: `Death-touch: ${nm(m)} (4+)`, side: m.side, dice: [r], ok: !ok, res: ok ? 'Paralysed' : 'shrugs it off' });
  if (ok) paralyse(m);
}
function paralyse(m) {
  if (!m.alive) return;
  m.paralysed = 1; m.fx.transfix = 1; if (G.cur === m.id) G.cur = null;
  if (isCav(m)) knockDown(m); else { m.prone = 1; setProne(m); }
  log(`${nm(m)} is Paralysed.`, m.side); G.ver++;
}
/* end of the End Phase: a Paralysed model recovers on a 6; then each friend in base contact may roll, one at a time */
async function paralyseRecover() {
  for (const m of alive().filter(m => m.paralysed)) {
    const groups = [];
    let r = d6(); if (r < 6 && isHero(m) && might(m) >= 6 - r) r = await askMight(m, r, 6, 'Recover from Paralysis');
    let ok = r >= 6; groups.push({ label: `Paralysed: ${nm(m)} (6)`, side: m.side, dice: [r], ok, res: ok ? 'recovers' : 'still Paralysed' });
    for (const o of alive(m.side).filter(o => o !== m && touching(o, m) && !o.paralysed)) {
      if (ok) break;
      let q = d6(); if (q < 6 && isHero(o) && might(o) >= 6 - q) q = await askMight(o, q, 6, `Rouse ${nm(m)}`);
      ok = q >= 6; groups.push({ label: `${nm(o)} tries to rouse ${nm(m)} (6)`, side: m.side, dice: [q], ok, res: ok ? 'recovers' : 'no' });
    }
    tray('Paralysis', groups);
    if (ok) { m.paralysed = 0; m.fx.transfix = 0; log(`${nm(m)} is no longer Paralysed.`, m.side); }
    else m.fx.transfix = 1;
    G.ver++;
  }
}
function songTarget(c, k, t) {
  if (k === 'hymn' ? t.side !== c.side : t.side === c.side) return k === 'hymn' ? 'choose a friend' : 'choose an enemy';
  if (warded(t, c.side)) return 'protected by the Valar';
  if (edge(c, t) > 12) return 'out of range (12″)';
  if (k === 'madrigal' && engaged(t)) return 'is in combat';
  if (k === 'madrigal' && flag(t, 'immovable')) return 'cannot be moved (Immovable Object)';
  if (t !== c && !canSee(c, t)) return 'no line of sight';
  return '';
}
/* Superior Intellect passes every Intelligence Test */
function intAuto(t, groups) { if (!flag(t, 'intellect')) return false; groups.push({ label: `Intelligence ${nm(t)}: Superior Intellect`, side: t.side, dice: [], ok: true, res: 'passed' }); return true; }
function intTest(t, groups) {
  if (intAuto(t, groups)) return true;
  const fog = G.powers.some(p => p.key === 'fog' && G.models[p.caster].alive && G.models[p.caster].side !== t.side && edge(G.models[p.caster], t) <= 6) ? 1 : 0;
  const eye = eyeNear(t) ? 1 : 0, ally = alliance(t);
  const r = [d6(), d6()], need = S(t).i, ok = r[0] + r[1] - fog - eye + ally >= need;
  groups.push({ label: `Intelligence ${nm(t)} ${need}+${fog ? ' -1 Fog' : ''}${eye ? ' -1 the Great Eye' : ''}${ally ? ' +1 Birth of an Alliance' : ''}`, side: t.side, dice: r, ok, res: ok ? 'passed' : 'failed' });
  return ok;
}
async function singSong(m, k, t) {
  G.pick = null; m.st.sang = 1; const groups = [];
  if (k === 'hymn') { t.fx.hymn = 1; log(`${nm(m)} sings the Hymn of Elbereth: ${nm(t)} fears nothing this turn.`, m.side); }
  if (k === 'lay') { const n = alive(m.side).filter(o => edge(o, m) <= 3 || o === m); for (const o of n) o.fx.lay = 1; log(`${nm(m)} sings the Lay of Gondolin: ${n.length} model${n.length > 1 ? 's' : ''} now cause Terror.`, m.side); }
  if (k === 'madrigal') {
    log(`${nm(m)} sings the Eldamar Madrigal to ${nm(t)}.`, m.side);
    if (intTest(t, groups)) log(`${nm(t)} shakes off the song.`, t.side);
    else {
      tray('Enchanting Song', groups);
      G.compel = { caster: m.id, target: t.id, full: 1 }; G.ver++;
      if (isAI(m.side) && window.AI) { const d = AI.compelTarget(t, true); if (d) await doCompel(d.x, d.z); else G.compel = null; }
      else flash(`Click where ${nm(t)} must go (max ${fmt(S(t).mv)}; not next to your models).`);
      refresh(); return;
    }
  }
  tray('Enchanting Song', groups); G.ver++; refresh();
}
function showScore() {
  const { vp, rows } = scoreVP();
  ask(`<h3>${esc(scenOf().name)} · score now</h3><p class="muted">${esc(scenOf().about || '')} These points count if the battle ended right now.</p>
    <div class="cols">${['good', 'evil'].map(s => `<div class="col ${s}"><h4>${SIDE[s].naam}: ${vp[s]} points</h4><p>${rows[s].map(([t, n]) => `${esc(t)}: ${n}`).join('<br>') || 'no points'}</p></div>`).join('<div class="vs">·</div>')}</div>
    <div class="btnrow"><button class="seal" data-v="ok">Close</button></div>`, 'local');
}
/* 3D markers */
const objG = new THREE.Group(); scene.add(objG);
let objSig = '';
function objMesh(o) {
  const top = new THREE.Group(), g = new THREE.Group(), y = heightAt(o.x, o.z);
  g.position.set(o.x, y, o.z); top.add(g);
  const stone = M(0x8d877c, { roughness: .95, flatShading: true }), dark = M(0x4f4a43, { roughness: 1, flatShading: true });
  if (o.kind === 'shards') { // the broken blade of Narsil lying in the grass
    if (o.gone) return top;
    const steel = M(0xd9dde2, { metalness: .9, roughness: .25 }), gold = M(0xd6ad52, { metalness: .9, roughness: .3 }), grip = M(0x3a281a, { roughness: .8 });
    g.add(part(new THREE.BoxGeometry(.07, .025, .5), steel, 0, .03, .1, 0, .2, 0));
    g.add(part(new THREE.BoxGeometry(.24, .04, .05), gold, -.05, .04, -.17, 0, .2, 0));
    g.add(part(new THREE.CylinderGeometry(.022, .022, .2, 8), grip, -.08, .04, -.3, Math.PI / 2, 0, .2));
    for (let i = 0; i < 4; i++) g.add(part(new THREE.BoxGeometry(.05, .02, .12 + i * .03), steel, .2 + Math.sin(i * 2.1) * .12, .02, .25 + Math.cos(i * 1.7) * .14, 0, i * 1.3, 0));
  } else if (o.kind === 'mirror' && o.gone) {
    const pale = M(0xd8d2c2, { roughness: .8 }), silver = M(0xc9ccd0, { metalness: .8, roughness: .3 });
    g.add(part(new THREE.CylinderGeometry(.55, .7, .14, 14), pale, 0, .07, 0));
    g.add(part(new THREE.CylinderGeometry(.12, .2, .3, 10), pale, 0, .28, 0, .2, 0, .15));
    for (let i = 0; i < 7; i++) { const sh = part(new THREE.TetrahedronGeometry(.09 + (i % 3) * .03), silver, Math.sin(i * 2.3) * .45, .16, Math.cos(i * 2.3) * .45, i, i * .7, 0); g.add(sh); }
  } else if (o.kind === 'mirror' && window.FigModel && FigModel.prop('galadriel', 'mirror', o.r)) {
    g.add(FigModel.prop('galadriel', 'mirror', o.r));
  } else if (o.kind === 'mirror') {
    const silver = M(0xc9ccd0, { metalness: .8, roughness: .3 }), pale = M(0xd8d2c2, { roughness: .8 }), water = M(0x30465c, { metalness: .2, roughness: .05, emissive: 0x0c1a2a });
    g.add(part(new THREE.CylinderGeometry(.55, .7, .14, 14), pale, 0, .07, 0));
    g.add(part(new THREE.CylinderGeometry(.12, .2, .55, 10), pale, 0, .4, 0));
    g.add(part(new THREE.CylinderGeometry(.6, .3, .2, 18), silver, 0, .76, 0));
    g.add(part(new THREE.CylinderGeometry(.53, .53, .02, 18), water, 0, .86, 0));
    g.add(part(new THREE.TorusGeometry(.6, .025, 6, 28), silver, 0, .86, 0, Math.PI / 2));
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const l = part(new THREE.SphereGeometry(.07, 8, 6), M(0x4f6a3a, { roughness: .6 }), Math.sin(a) * .2, .4, Math.cos(a) * .2); l.scale.set(.5, 1.6, .25); l.rotation.y = a; g.add(l); }
  } else if (o.kind === 'drum') {
    if (o.carried) return top;
    const wood = M(0x3a2618, { roughness: .85 }), hide = M(0xb5a07a, { roughness: .9 }), iron = M(0x3c3834, { metalness: .6, roughness: .5 }), bone = M(0xd9ceb4, { roughness: .7 });
    if (o.gone) {
      for (let i = 0; i < 6; i++) { const b = part(new THREE.BoxGeometry(.5, .06, .1), wood, Math.sin(i * 1.7) * .3, .05, Math.cos(i * 2.3) * .3); b.rotation.y = i * 1.2; g.add(b); }
      g.add(part(new THREE.TorusGeometry(.4, .03, 4, 16, 4), iron, 0, .05, 0, Math.PI / 2));
    } else {
      for (const s of [-1, 1]) { g.add(part(new THREE.BoxGeometry(.08, .95, .08), wood, s * .48, .48, 0)); g.add(part(new THREE.ConeGeometry(.04, .14, 4), bone, s * .48, 1.0, 0)); }
      g.add(part(new THREE.BoxGeometry(1.04, .07, .08), wood, 0, .93, 0));
      const d = new THREE.Group(); d.position.y = .52; g.add(d);
      d.add(part(new THREE.CylinderGeometry(.4, .4, .62, 18), wood, 0, 0, 0, 0, 0, Math.PI / 2));
      for (const s of [-1, 1]) { d.add(part(new THREE.CylinderGeometry(.41, .41, .02, 18), hide, s * .32, 0, 0, 0, 0, Math.PI / 2)); d.add(part(new THREE.TorusGeometry(.4, .02, 4, 18), iron, s * .22, 0, 0, 0, Math.PI / 2, 0)); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; d.add(part(new THREE.BoxGeometry(.62, .02, .02), M(0x2a1e14), 0, Math.sin(a) * .405, Math.cos(a) * .405)); }
    }
  } else if (o.kind === 'greatEye') { // the Great Eye: a lidless eye of fire, wreathed in flame, on a 25mm base of black rock
    const rock = M(0x1e1a18, { roughness: 1, flatShading: true }), fire = M(0xff6a14, { emissive: 0xff5a0a, emissiveIntensity: 1.4, roughness: .4 }), gold = M(0xffc04a, { emissive: 0xffb030, emissiveIntensity: 1.5 }), slit = M(0x050303, { roughness: 1 });
    g.add(part(new THREE.CylinderGeometry(.48, .5, .1, 16), rock, 0, .05, 0));
    const ey = new THREE.Group(); ey.position.y = .75; g.add(ey); ey.userData.spin = 1;
    const ball = part(new THREE.SphereGeometry(.3, 16, 12), fire, 0, 0, 0); ball.scale.set(1.5, .7, .35); ey.add(ball);
    const iris = part(new THREE.SphereGeometry(.2, 14, 10), gold, 0, 0, .06); iris.scale.set(1.2, .62, .3); ey.add(iris);
    ey.add(part(new THREE.BoxGeometry(.05, .26, .05), slit, 0, 0, .13));
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const f = part(new THREE.ConeGeometry(.06, .3, 5), fire, Math.cos(a) * .48, Math.sin(a) * .24, 0, 0, 0, a - Math.PI / 2); ey.add(f); }
    g.add(part(new THREE.CylinderGeometry(.04, .07, .55, 6), rock, 0, .35, 0));
  } else if (o.kind === 'nest') { // a ring of charred bones and stones around three great eggs
    const bone = M(0xd9ceb4, { roughness: .7 }), egg = M(0x6b5a45, { roughness: .5, metalness: .1 });
    g.add(part(new THREE.CylinderGeometry(.48, .5, .06, 14), dark, 0, .03, 0));
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; g.add(part(new THREE.BoxGeometry(.32, .05, .06), i % 2 ? bone : stone, Math.sin(a) * .38, .09, Math.cos(a) * .38, 0, a + 1.2, .2)); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .4, e = part(new THREE.SphereGeometry(.11, 10, 8), egg, Math.sin(a) * .12, .16, Math.cos(a) * .12); e.scale.set(1, 1.35, 1); g.add(e); }
  } else if (o.kind === 'gold') { // a little heap of coins and a cup, floating over the head of its bearer
    if (o.gone) return top;
    const gold = M(0xd6ad52, { metalness: .9, roughness: .28, emissive: 0x3a2a08 });
    const c = o.carrier != null ? G.models[o.carrier] : null, up = c ? c.height + .45 : 0;
    for (let i = 0; i < 7; i++) g.add(part(new THREE.CylinderGeometry(.09, .09, .02, 12), gold, Math.sin(i * 2.1) * .12, up + .02 + (i % 4) * .025, Math.cos(i * 2.1) * .12, (i % 3) * .2, 0, (i % 2) * .3));
    g.add(part(new THREE.CylinderGeometry(.07, .04, .16, 10), gold, .05, up + .12, -.04));
  } else if (o.kind === 'obj') {
    g.add(part(new THREE.CylinderGeometry(OBJR, OBJR * 1.08, .12, 7), dark, 0, .06, 0));
    const st = part(new THREE.CylinderGeometry(.12, .2, 1.1, 5), stone, 0, .62, 0); st.rotation.z = .06; g.add(st);
    g.add(part(new THREE.DodecahedronGeometry(.14, 0), stone, .26, .16, .1), part(new THREE.DodecahedronGeometry(.1, 0), stone, -.22, .13, -.16));
    const rune = part(new THREE.PlaneGeometry(.12, .5), M(0xd9c79a, { emissive: 0x5a4826, roughness: .8 }), 0, .66, .135); g.add(rune);
  } else if (!o.gone) {
    const wood = M(0x7a5a38, { roughness: .9 }), band = M(0x3e3226, { roughness: .8 }), sack = M(0xb5a079, { roughness: 1 });
    g.add(part(new THREE.BoxGeometry(.62, .46, .5), wood, -.18, .23, .05), part(new THREE.BoxGeometry(.66, .05, .54), band, -.18, .3, .05));
    g.add(part(new THREE.BoxGeometry(.42, .34, .4), wood, -.12, .63, .02));
    for (const [bx, bz] of [[.38, -.2], [.42, .3]]) { g.add(part(new THREE.CylinderGeometry(.19, .17, .5, 10), wood, bx, .25, bz)); g.add(part(new THREE.TorusGeometry(.185, .02, 4, 14), band, bx, .37, bz, Math.PI / 2)); g.add(part(new THREE.TorusGeometry(.18, .02, 4, 14), band, bx, .13, bz, Math.PI / 2)); }
    const s = part(new THREE.SphereGeometry(.2, 8, 6), sack, -.5, .16, -.32); s.scale.set(1, .7, 1.2); g.add(s);
  } else {
    const ash = M(0x2a2420, { roughness: 1 }), ember = M(0x3a2216, { emissive: 0x7a2a08, roughness: 1 });
    g.add(part(new THREE.CylinderGeometry(SUPR * .9, SUPR, .05, 12), ash, 0, .03, 0));
    for (let i = 0; i < 6; i++) { const b = part(new THREE.BoxGeometry(.5, .06, .08), i % 2 ? ember : ash, Math.sin(i) * .25, .08 + i * .015, Math.cos(i * 2) * .25); b.rotation.y = i * 1.1; g.add(b); }
  }
  const ring = loop3(o.x, o.z, o.r + (o.kind === 'obj' ? 3 : .05), 0xf3e3b5, o.kind === 'obj' ? .35 : .6); top.add(ring); top.userData.ring = ring;
  for (const c of g.children) if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; }
  return top;
}
function vineMesh(p) {
  const g = new THREE.Group(), y = heightAt(p.x, p.z), green = M(0x3f5a2a, { roughness: .9 }), dark = M(0x2c3d1e, { roughness: 1 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = .2 + (i % 3) * .12; const c = part(new THREE.TorusGeometry(.25 + (i % 2) * .1, .03, 4, 10, Math.PI), i % 2 ? green : dark, p.x + Math.sin(a) * r, y + .1, p.z + Math.cos(a) * r, Math.PI / 2 * (i % 2), a, 0); g.add(c); }
  g.add(loop3(p.x, p.z, 3.5, 0x6f8f3a, .55));
  return g;
}
function updateObjVis() {
  if (G) for (const m of G.models) { const g = objs[m.id]; if (g && m.alive && !(tool === 'eye' && look.id === m.id)) g.visible = !hiddenM(m); }
  const all = (G && G.obj || []).concat(G && G.props || []);
  for (const o of (G && G.props || []).filter(o => o.carried && !o.gone)) syncDrum(o);
  for (const o of (G && G.props || []).filter(o => o.kind === 'gold' && o.carrier != null && !o.gone)) { const c = G.models[o.carrier]; o.x = c.x; o.z = c.z; }
  const sig = all.map(o => o.id + ':' + (o.gone ? 1 : 0) + (o.kind === 'drum' || o.kind === 'nest' || o.kind === 'gold' || o.kind === 'greatEye' ? ':' + o.x.toFixed(2) + o.z.toFixed(2) + (o.carrier != null ? 'c' : '') : '')).join(',') + '|' + (G && G.scen) + '|' + (G && G.powers || []).filter(p => p.key === 'vines').map(p => p.x.toFixed(1) + p.z.toFixed(1)).join(',');
  if (sig !== objSig) { objSig = sig; while (objG.children.length) objG.remove(objG.children[0]); for (const o of all) { const m = objMesh(o); m.userData.o = o.id; objG.add(m); } for (const p of G.powers.filter(p => p.key === 'vines')) { const v = vineMesh(p); objG.add(v); } }
  for (const g of objG.children) {
    const o = all.find(q => q.id === g.userData.o);
    if (o) g.visible = !((G.props || []).includes(o) && propHidden(o));
    if (!o || !g.userData.ring) continue;
    const r = g.userData.ring.material, h = o.kind === 'obj' ? objHolder(o) : o.kind === 'mirror' || o.kind === 'drum' || o.kind === 'nest' || o.kind === 'gold' ? o.owner : o.gone ? null : o.side;
    r.color.set(G.propSel === o.id ? 0xffffff : h ? SIDE[h].hex : 0xf3e3b5); r.opacity = o.gone ? 0 : G.propSel === o.id ? 1 : h ? .75 : .35;
  }
}
function place(m, x, z) { m.x = x; m.z = z; if (m.cmd != null) syncAboard(m); }
function inZone(side, x, z, r) { const sg = edgeSg(side); return sg * z - r >= HALF - zoneDepth() - 1e-6 && Math.abs(z) + r <= HALF && Math.abs(x) + r <= HALF; }
function buildFigures() { for (const k in objs) { scene.remove(objs[k]); delete objs[k]; } hitMeshes.length = 0; for (const m of G.models) refigure(m); objSig = ''; updateObjVis(); }
function refigure(m) {
  if (objs[m.id]) { scene.remove(objs[m.id]); const i = hitMeshes.indexOf(objs[m.id].userData.hit); if (i >= 0) hitMeshes.splice(i, 1); }
  const g = buildFigure(m); g.position.set(m.x, baseY(m), m.z); g.rotation.y = m.rot; g.visible = !!m.alive;
  objs[m.id] = g; scene.add(g); hitMeshes.push(g.userData.hit); setProne(m);
  if (m.ringOn) setGhost(m);
}
function setProne(m) { const g = objs[m.id]; if (!g) return; const b = g.userData.body; b.rotation.x = m.prone ? -1.45 : 0; b.position.y = m.prone ? .25 : .13; b.position.z = m.prone ? -.35 * m.height / 1.3 : 0; }

/* ================= Blocking, line of sight ================= */
/* Invisible (the One Ring): models of either side may move through him, and he moves through anyone and ignores enemy Control Zones,
   as long as nobody ends on top of somebody else. Ringwraiths and Sauron (Will of Evil) are not fooled. */
const unseen = (m, o) => !!(m.ringOn && !flag(o, 'willOfEvil')) || kin(m, o);
let relent = null;   // Relentless Advance: { id, land } while a charge through friends is worked out (chargeSpot)
const relentFriend = (m, o) => o.side === m.side && o !== m && o.on == null && (flag(m, 'relentless') || []).some(k => kwHas(o, k));
const passes = (m, o) => unseen(m, o) || unseen(o, m) || !!(relent && relent.id === m.id && relentFriend(m, o));
/* through: models that m may pass through do not count (never for the spot where a move ends) */
function blockedAt(x, z, m, lowBlocks, ignore, through) {
  if (Math.abs(x) > HALF - m.r || Math.abs(z) > HALF - m.r) return 'board edge';
  const t = terrainBlock(x, z, m.r, lowBlocks); if (t) return t;
  if (!through && m.height) { const e = onEdge(m, x, z); if (e) return e; }
  if (G.obj) for (const o of G.obj) if (o.kind === 'supply' && !o.gone && Math.hypot(x - o.x, z - o.z) < o.r + m.r - .02) return 'supplies';
  if (G.props) for (const o of G.props) if (!o.gone && !o.carried && !FLATPROP.includes(o.kind) && Math.hypot(x - o.x, z - o.z) < o.r + m.r - .02) return propName(o);
  for (const o of G.models) if (o.alive && o !== m && o !== ignore && o.on == null && !hiddenM(o) && Math.hypot(x - o.x, z - o.z) < o.r + m.r - .02 && !(through && passes(m, o)) && !(relent && relent.land && relent.id === m.id && relentFriend(m, o))) return 'another model';
  return '';
}
const losRay = new THREE.Raycaster();
function eyeOf(m) { return new V(m.x, baseY(m) + (m.prone ? .3 : m.height * .88), m.z); }
function los(a, b) {
  const eye = eyeOf(a), hb = baseY(b), L = Math.hypot(b.x - a.x, b.z - a.z) || 1, px = -(b.z - a.z) / L, pz = (b.x - a.x) / L;
  const H = b.prone ? b.height * .4 : b.height, W = Math.min(b.r * .8, .45);
  const pts = [[0, .92], [0, .65], [0, .38], [W, .7], [-W, .7], [W * .5, .22], [-W * .5, .22]];
  const rays = [], pieces = new Map(); let vis = 0;
  const ignoreNear = [];
  for (const mesh of losMeshes) { if (!['low wall', 'rock', 'hedge', 'barricade'].includes(mesh.userData.label)) continue; const p = mesh.position; if (Math.hypot(p.x - a.x, p.z - a.z) < a.r + .55) ignoreNear.push(mesh.userData.pid); }
  for (const [o, y] of pts) {
    const tp = new V(b.x + px * o, hb + .13 + y * H, b.z + pz * o), dir = tp.clone().sub(eye), dist = dir.length(); dir.normalize();
    let block = null;
    for (let s = 1; s < 30; s++) { const q = eye.clone().addScaledVector(dir, dist * s / 30); if (q.y < heightAt(q.x, q.z) - .02) { const lg = q.y >= groundAt(q.x, q.z) - .02; block = { pid: lg ? 'ledge' : 'hill', label: lg ? 'ledge' : 'hill', d: Math.hypot(q.x - a.x, q.z - a.z) }; break; } }
    if (!block) { losRay.set(eye, dir); losRay.near = 0; losRay.far = dist - .05;
      for (const h of losRay.intersectObjects(losMeshes, false)) { if (ignoreNear.includes(h.object.userData.pid)) continue; block = { pid: h.object.userData.pid, label: h.object.userData.label, d: Math.hypot(h.point.x - a.x, h.point.z - a.z) }; break; } }
    // d: how far from the shooter the piece stands, so In The Way Tests can be taken closest first (Rules Manual p.22)
    if (block) { const prev = pieces.get(block.pid); if (!prev || block.d < prev.d) pieces.set(block.pid, block); } else vis++;
    rays.push({ from: eye, to: tp, ok: !block });
  }
  // Stalk Unseen: an Infantry model in an Elven cloak, partly hidden by terrain, cannot be seen beyond 6"
  const stalk = !!(b.gear && (b.gear.cloak || flag(b, 'stalk')) && !isCav(b) && vis > 0 && vis < pts.length && pieces.size && Math.hypot(b.x - a.x, b.z - a.z) - a.r - b.r > 6);
  if (stalk) { vis = 0; for (const r of rays) r.ok = false; }
  return { vis, total: pts.length, pieces: [...pieces.values()], rays, stalk };
}
const canSee = (a, b) => !(b.ringOn && a.side !== b.side && b.alive && !flag(a, 'willOfEvil')) && (!!U(a).flags.masterOfBirds || los(a, b).vis > 0);   // Master of Birds (Radagast): Line of Sight to any point
/* Expert Rider (Rules Manual p.125): a model with it does not need Line of Sight to Charge */
const seesToCharge = (a, b) => canSee(a, b) || !!flag(a, 'expertRider') || !!flag(a, 'fellSight');   // Will of Evil: Ringwraiths ignore Invisible

/* ================= Path finding ================= */
const GS = .5, GN = BOARD / GS;
let gridCache = null;
setMap('classic');   // the table shown behind the menus, until a game picks its own battlefield
/* Obstacles (Rules Manual p.31-34): a model steps over anything up to half its own height, takes a Jump Test for anything up to its
   height and a Climb Test for anything higher (Cavalry cannot climb). Low walls, hedges and barricades are crossed; ledges have a top. */
const obstacle = (m, h) => h > m.height / 2 + 1e-6;
const skipsTests = m => !!((flag(m, 'fly') && !m.prone) || flag(m, 'swift') || flag(m, 'spectralWalk') || gifted(m, 'sam'));   // Swift Movement ignores Obstacles, Spectral Walk always passes, Sam's Elven rope always counts as a 6
const inRect = (w, x, z, r = 0) => x > w[0] - r && x < w[2] + r && z > w[1] - r && z < w[3] + r;
const wallUnder = (m, x, z, r = 0) => LOWWALLS.find(w => obstacle(m, w[4]) && inRect(w, x, z, r)) || null;
/* a spot where a model cannot stand: astride an Obstacle or half over the edge of a ledge */
const onEdge = (m, x, z) => wallUnder(m, x, z, m.r) ? 'low wall' : LEDGES.length && ledgeEdge(x, z, m.r) ? 'the edge of the ledge' : '';
/* where a move ENDS: no model may stop with its base on a low wall, hedge, barricade or ledge edge, even one it steps over
   (the base is drawn on the ground, so it would sink into the wall). Models may still pass over them on the way. */
function endBlocked(m, x, z, ignore, through) {
  const b = blockedAt(x, z, m, 0, ignore, through); if (b) return b;
  if (!m.height || (flag(m, 'fly') && !m.prone)) return '';
  if (LOWWALLS.some(w => inRect(w, x, z, m.r))) return 'low wall';
  if (LEDGES.length && ledgeEdge(x, z, m.r)) return 'the edge of the ledge';
  return '';
}
/* the path in steps of 0.1", with the leg each step belongs to */
function samples(pts) {
  const out = [{ x: pts[0][0], z: pts[0][1], i: 1 }];
  for (let i = 1; i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .1)); for (let k = 1; k <= n; k++) out.push({ x: x0 + (x1 - x0) * k / n, z: z0 + (z1 - z0) * k / n, i }); }
  return out;
}
/* the Obstacles a path crosses, in order: { j: step, kind: 'jump' | 'climb', h, down } */
function crossings(m, pts, s) {
  if ((flag(m, 'fly') && !m.prone) || (!LEDGES.length && !LOWWALLS.some(w => obstacle(m, w[4])))) return [];
  s = s || samples(pts);
  const out = []; let w0 = wallUnder(m, s[0].x, s[0].z), l0 = levelAt(s[0].x, s[0].z);
  for (let j = 1; j < s.length; j++) {
    const w = wallUnder(m, s[j].x, s[j].z), l = levelAt(s[j].x, s[j].z);
    if (w && w !== w0) out.push({ j, kind: w[4] <= m.height + 1e-6 ? 'jump' : 'climb', h: w[4], what: w[5] || 'low wall' });
    const dh = Math.abs(l - l0);
    if (l > l0 ? obstacle(m, dh) : dh > m.height + 1e-6) out.push({ j, kind: dh <= m.height + 1e-6 ? 'jump' : 'climb', h: dh, down: l < l0, what: 'ledge' });
    w0 = w; l0 = l;
  }
  return out;
}
/* climbing counts the height as Difficult Terrain; Swift Movement and Spectral Walk only the height itself; a jump costs nothing extra */
const crossCost = (m, c) => flag(m, 'swift') ? c.h : c.kind === 'climb' ? c.h * (flag(m, 'spectralWalk') ? 1 : 2) : 0;
/* does the straight line from (x0, z0) to (x1, z1) cut through the rectangle? */
function cutsRect(w, x0, z0, x1, z1) {
  let a = 0, b = 1; const dx = x1 - x0, dz = z1 - z0;
  for (const [p, d, lo, hi] of [[x0, dx, w[0], w[2]], [z0, dz, w[1], w[3]]]) {
    if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return false; continue; }
    let t0 = (lo - p) / d, t1 = (hi - p) / d; if (t0 > t1) [t0, t1] = [t1, t0];
    a = Math.max(a, t0); b = Math.min(b, t1); if (a >= b) return false;
  }
  return true;
}
/* ---------- Defended positions (Rules Manual p.54-57) ----------
   A Barrier protects whoever stands against it when it is at least half the attacker's height and the defender can see over it;
   a ledge does the same for whoever stands at its edge, unless it is taller than the attacker (then he cannot be charged from below). */
const barrierFor = (m, h) => h >= m.height / 2 - 1e-6;
const atWall = (e, w) => { const dx = Math.max(w[0] - e.x, 0, e.x - w[2]), dz = Math.max(w[1] - e.z, 0, e.z - w[3]); const d = Math.hypot(dx, dz); return d > 0 && d <= e.r + .12; };
const canDefend = e => e.alive && !e.prone && e.on == null && !e.engine && !flag(e, 'warBeast');
const defendsWall = (e, w, m) => canDefend(e) && barrierFor(m, w[4]) && e.height * .88 > w[4] && atWall(e, w);
function defendsLedge(e, m) {   // the ledge on whose edge e stands above m, or null
  if (!LEDGES.length || !canDefend(e)) return null;
  const l = ledgeAt(e.x, e.z); if (!l || !barrierFor(m, l[4]) || l[4] > m.height + 1e-6) return null;
  return Math.min(e.x - l[0], l[2] - e.x, e.z - l[1], l[3] - e.z) <= e.r + .12 ? l : null;
}
/* the enemies whose Control Zone reaches over a Barrier against m: he cannot cross it there */
let holdCache = null;
function holders(m) {
  const key = m.id + '|' + G.ver; if (holdCache && holdCache.key === key) return holdCache.v;
  const v = [];
  if (LOWWALLS.length || LEDGES.length) for (const e of alive(other(m.side))) {
    if (!hasCZ(e) || unseen(m, e)) continue;
    for (const w of LOWWALLS) if (defendsWall(e, w, m)) v.push({ e, w });
    const l = defendsLedge(e, m); if (l) v.push({ e, l });
  }
  holdCache = { key, v }; return v;
}
/* may m's centre not pass here because the Barrier under it is defended? up: he is climbing onto a ledge at this step */
const heldAt = (m, x, z, up) => { for (const o of holders(m)) if ((o.w ? inRect(o.w, x, z) : up && o.l === up) && Math.hypot(x - o.e.x, z - o.e.z) - o.e.r - m.r < 1) return o.e; return null; };
/* a Control Zone stops at impassable terrain and at Obstacles, except where its owner defends them */
function czStops(e, x, z, m) {
  for (const w of WALLS) if (cutsRect(w, e.x, e.z, x, z)) return true;
  for (const w of LOWWALLS) if (obstacle(m, w[4]) && cutsRect(w, e.x, e.z, x, z) && !defendsWall(e, w, m)) return true;
  if (LEDGES.length && obstacle(m, Math.abs(levelAt(e.x, e.z) - levelAt(x, z)))) return !(levelAt(e.x, e.z) > levelAt(x, z) && defendsLedge(e, m));
  return false;
}
/* a Doorway: only one model may charge a defender from each side of it. Returns the Doorway e holds against m, or null */
const doorAxis = D => D[2] - D[0] > D[3] - D[1] ? 'x' : 'z';
function doorOf(e, m) {
  if (!DOORS.length || !canDefend(e)) return null;
  for (const D of DOORS) {
    const ax = doorAxis(D), lo = ax === 'x' ? D[0] : D[1], hi = ax === 'x' ? D[2] : D[3], p = ax === 'x' ? e.x : e.z;
    if (!inRect(D, e.x, e.z, .3) || p < lo || p > hi) continue;
    if (4 * e.r <= hi - lo) continue;                                        // two such models fit side by side: too big to defend
    if (Math.max(p - e.r - lo, hi - p - e.r) >= 2 * m.r) continue;           // m could squeeze past without touching him
    return D;
  }
  return null;
}
const doorSide = (D, x, z) => Math.sign(doorAxis(D) === 'x' ? z - (D[1] + D[3]) / 2 : x - (D[0] + D[2]) / 2) || 1;
const doorTaken = (D, e, x, z) => !!(G.links && G.links.some(L => L.door && L.d === e.id && linkOn(L) && doorSide(D, L.ax, L.az) === doorSide(D, x, z)));
/* where m stands to charge e over a Barrier or up at a ledge: against the far side of it, as close to him as possible */
function overSpot(m, e) {
  if (!LOWWALLS.length && !LEDGES.length) return null;
  if ((G.links || []).some(L => !L.door && L.d === e.id && linkOn(L))) return null;   // only a single model may charge over it
  const budget = moveBudget(m) - (drumBonus(m) ? 3 : 0), gap = .01, spots = [];
  const sides = (w, out) => {   // the point on the other side of the wall, or below the edge he stands on
    if (e.x > w[0] - .2 && e.x < w[2] + .2) spots.push(...[[w[1], -1], [w[3], 1]].filter(([z, sg]) => out ? Math.abs(e.z - z) <= e.r + .12 : Math.sign((w[1] + w[3]) / 2 - e.z) === sg).map(([z, sg]) => ({ z: z + sg * (m.r + gap), x: e.x, ax: 'x', lo: w[0], hi: w[2] })));
    if (e.z > w[1] - .2 && e.z < w[3] + .2) spots.push(...[[w[0], -1], [w[2], 1]].filter(([x, sg]) => out ? Math.abs(e.x - x) <= e.r + .12 : Math.sign((w[0] + w[2]) / 2 - e.x) === sg).map(([x, sg]) => ({ x: x + sg * (m.r + gap), z: e.z, ax: 'z', lo: w[1], hi: w[3] })));
  };
  for (const w of LOWWALLS) if (defendsWall(e, w, m)) sides(w, false);
  const l = defendsLedge(e, m); if (l && !sameLevel(m, e)) sides(l, true);
  let best = null;
  for (const s of spots) for (let k = 0; k <= 12; k++) {
    const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .15, x = s.x + (s.ax === 'x' ? off : 0), z = s.z + (s.ax === 'z' ? off : 0), p0 = s.ax === 'x' ? x : z;
    if (p0 < s.lo - .2 || p0 > s.hi + .2 || Math.hypot(x - m.x, z - m.z) > budget + 1e-6 || blockedAt(x, z, m, 0) || endTether(m, x, z)) continue;
    if (alive(e.side).some(o => o !== e && o.on == null && Math.hypot(x - o.x, z - o.z) - o.r - m.r <= .06 && Math.abs(levelAt(x, z) - levelAt(o.x, o.z)) < .3)) continue;
    const p = Math.hypot(x - m.x, z - m.z) < .02 ? { pts: [[m.x, m.z], [x, z]], cost: 0 } : findPath(m, x, z, 'charge', e); if (p.err || p.cost > budget + 1e-6) continue;
    if (!best || p.cost < best.cost) best = { x, z, cost: p.cost, pts: p.pts, also: [], over: 1 };
    break;
  }
  return best;
}
function costMul(m, x, z) {
  const vine = G && G.powers.some(p => p.key === 'vines' && G.models[p.caster].side !== m.side && Math.hypot(x - p.x, z - p.z) <= 3.5 + m.r);
  if (flag(m, 'fly') || flag(m, 'spectralWalk')) return 1;   // Spectral Walk: never slowed by Difficult Terrain
  // Difficult Terrain (Rules Manual p.10): the penalty applies so long as any part of the base is in it, so the centre and
  // the edge of the base are all looked at; a Woodland Creature counts woods as open ground, not other terrain
  const pts = [[x, z], [x + m.r, z], [x - m.r, z], [x, z + m.r], [x, z - m.r]];
  const found = pts.map(([px, pz]) => areaAt(px, pz)).filter(Boolean);
  const area = found.find(a => a.kind !== 'wood') || found[0];
  if (!area) return vine ? (isCav(m) ? 4 : 2) : 1;
  if (flag(m, 'swift') && area.kind !== 'water') return 1;   // Swift Movement: not slowed, except by water features
  // Woodland Creatures move through woods as open ground, but not through marsh, water or rubble
  if (area.kind === 'wood' && (isCav(m) ? MOUNTS[m.mount.key].woodland : flag(m, 'woodland'))) return vine ? 2 : 1;
  if (isCav(m)) return MOUNTS[m.mount.key].mearas ? 2 : 4; return 2;
}
function buildGrid(m, mode, target) {
  const key = m.id + mode + (target ? target.id : '') + (relent ? 'r' + (relent.land || 0) : '') + '.' + G.ver;
  if (gridCache && gridCache.key === key) return gridCache;
  const blk = new Uint8Array(GN * GN), en = alive(other(m.side)).filter(e => e !== m);
  const czs = en.filter(e => hasCZ(e) && !unseen(m, e)), startIn = czs.filter(e => edge(m, e) < 1 && !czStops(e, m.x, m.z, m));   // Control Zones do not change while the grid is built
  for (let gx = 0; gx < GN; gx++) for (let gz = 0; gz < GN; gz++) {
    const x = -HALF + (gx + .5) * GS, z = -HALF + (gz + .5) * GS;
    let b = blockedAt(x, z, m, 0, null, 1) ? 1 : 0;
    if (!b && heldAt(m, x, z, ledgeAt(x, z))) b = 1;
    // a charge that is inside its target's Control Zone may ignore the other enemies' zones (p.27-28, Examples 6-9)
    const inTarget = !!target && Math.hypot(x - target.x, z - target.z) - target.r - m.r < 1 - 1e-3;
    if (!b && (mode === 'move' || target) && !inTarget) for (const e of czs) {
      if (e === target) continue;
      const ed = Math.hypot(x - e.x, z - e.z) - e.r - m.r;
      if (ed < 1 && !czStops(e, x, z, m)) { if (startIn.includes(e)) { if (ed < edge(m, e) - .05) { b = 1; break; } } else { b = 1; break; } }
    }
    blk[gx * GN + gz] = b;
  }
  return (gridCache = { key, blk });
}
function segClear(m, x0, z0, x1, z1, mode, target) {
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / .1)), en = alive(other(m.side)).filter(e => !unseen(m, e));
  const startIn = en.filter(e => hasCZ(e) && edge(m, e) < 1 && !czStops(e, m.x, m.z, m));
  let lv = levelAt(x0, z0), rim = LEDGES.length && ledgeEdge(x0, z0, m.r) ? -1 : null, inT = false;
  // a charge that Jumps, Leaps or Climbs is forced over the terrain: where it lands is handled by landedFoe (the Jump landing rule)
  // the zones that count here, worked out once: hasCZ is slow, and this runs at every step of the path
  const czs = mode === 'move' || (mode === 'charge' && target) ? en.filter(e => hasCZ(e)) : [];
  let forced = null, skipCZ = false;   // forced: a Jump or Climb in this segment, worked out only when a zone is in the way (cheap, so asked late)
  const isForced = () => forced == null ? (forced = crossings(m, [[x0, z0], [x1, z1]]).length > 0) : forced;
  for (let i = 1; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n;
    const r = blockedAt(x, z, m, 0, target, 1); if (r) return r;
    let up = null;
    if (LEDGES.length) {
      const l = levelAt(x, z), on = ledgeEdge(x, z, m.r);
      if (l !== lv && isCav(m) && Math.abs(l - lv) > m.height) return 'too high for a mount';
      if (l > lv) up = ledgeAt(x, z);
      if (on && rim == null) rim = lv; else if (!on && rim != null) { if (rim === l) return 'the ledge'; rim = null; }   // over the edge, never along it
      lv = l;
    }
    const held = heldAt(m, x, z, up); if (held) return `${nm(held)} defends the ${up ? 'ledge' : 'barrier'}`;
    // a charge: the first Control Zone it enters must be its target's; once inside that, it may ignore the others (p.27-28)
    if (mode === 'charge' && target && !inT && Math.hypot(x - target.x, z - target.z) - target.r - m.r < 1 - 1e-3) inT = true;
    if (mode === 'move' || (mode === 'charge' && target && !inT && !skipCZ)) for (const e of czs) {
      if (e === target) continue;
      const ed = Math.hypot(x - e.x, z - e.z) - e.r - m.r;
      if (ed < 1 - 1e-3 && !czStops(e, x, z, m)) { if (mode === 'charge' && isForced()) { skipCZ = true; break; } if (!startIn.includes(e)) return 'Control Zone of ' + nm(e); if (ed < edge(m, e) - .05) return 'closer to ' + nm(e); }
    }
  }
  return '';
}
function pathCost(m, pts) {
  let c = 0;
  for (let i = 1; i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / .1));
    for (let k = 0; k < n; k++) { const t = (k + .5) / n; c += d / n * costMul(m, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t); } }
  for (const k of crossings(m, pts)) c += crossCost(m, k);
  return c;
}
function findPath(m, tx, tz, mode, target) {
  const end = endBlocked(m, tx, tz, target); if (end) return { err: end };
  // whoever ignores Control Zones may still not end in base contact without charging
  if (mode === 'move' && (m.ringOn || m.traitor) && alive(other(m.side)).some(e => e.on == null && !e.engine && !touching(m, e) && Math.hypot(tx - e.x, tz - e.z) - e.r - m.r <= .06)) return { err: 'in base contact: charge instead' };
  if (flag(m, 'fly') && !m.prone) {
    if (inWood(tx, tz)) return { err: 'cannot land in the woods' };
    if (mode === 'move' && alive(other(m.side)).some(e => hasCZ(e) && !unseen(m, e) && Math.hypot(tx - e.x, tz - e.z) - e.r - m.r < 1)) return { err: 'lands in a Control Zone: charge instead' };
    return { pts: [[m.x, m.z], [tx, tz]], cost: Math.hypot(tx - m.x, tz - m.z) };
  }
  if (!segClear(m, m.x, m.z, tx, tz, mode, target)) { const pts = [[m.x, m.z], [tx, tz]]; return { pts, cost: pathCost(m, pts) }; }
  const grid = buildGrid(m, mode, mode === 'charge' ? target : null).blk;
  const ci = (x, z) => [Math.max(0, Math.min(GN - 1, Math.floor((x + HALF) / GS))), Math.max(0, Math.min(GN - 1, Math.floor((z + HALF) / GS)))];
  const [sx, sz] = ci(m.x, m.z), [ex, ez] = ci(tx, tz);
  const gscore = new Float32Array(GN * GN).fill(Infinity), from = new Int32Array(GN * GN).fill(-1), closed = new Uint8Array(GN * GN);
  const hf = [], hi = [];
  const push = (f, i) => { let k = hf.length; hf.push(f); hi.push(i); while (k) { const pa = (k - 1) >> 1; if (hf[pa] <= hf[k]) break; [hf[pa], hf[k]] = [hf[k], hf[pa]]; [hi[pa], hi[k]] = [hi[k], hi[pa]]; k = pa; } };
  const pop = () => { const r = hi[0], lf = hf.pop(), li = hi.pop(); if (hf.length) { hf[0] = lf; hi[0] = li; let k = 0; for (;;) { const a = 2 * k + 1, b = a + 1; let m2 = k; if (a < hf.length && hf[a] < hf[m2]) m2 = a; if (b < hf.length && hf[b] < hf[m2]) m2 = b; if (m2 === k) break; [hf[m2], hf[k]] = [hf[k], hf[m2]]; [hi[m2], hi[k]] = [hi[k], hi[m2]]; k = m2; } } return r; };
  push(0, sx * GN + sz); gscore[sx * GN + sz] = 0;
  const h = i => Math.hypot(Math.floor(i / GN) - ex, i % GN - ez) * GS;
  const lim = S(m).mv * 2.5 + 6;
  let found = -1;
  while (hf.length) {
    const cur = pop();
    if (closed[cur]) continue; closed[cur] = 1;
    if (cur === ex * GN + ez) { found = cur; break; }
    const cx = Math.floor(cur / GN), cz = cur % GN;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      if (!dx && !dz) continue;
      const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= GN || nz >= GN) continue;
      const ni = nx * GN + nz; if (closed[ni] || (grid[ni] && ni !== ex * GN + ez)) continue;
      const wx = -HALF + (nx + .5) * GS, wz = -HALF + (nz + .5) * GS;
      let g2 = gscore[cur] + Math.hypot(dx, dz) * GS * costMul(m, wx, wz);
      if (LEDGES.length) {   // climbing costs its height; hugging the rim is to be avoided
        const dh = Math.abs(levelAt(wx, wz) - levelAt(-HALF + (cx + .5) * GS, -HALF + (cz + .5) * GS));
        if (dh > m.height + 1e-6) { if (isCav(m)) continue; g2 += crossCost(m, { kind: 'climb', h: dh }); }
        if (ledgeEdge(wx, wz, m.r)) g2 += .6;
      }
      if (g2 > lim) continue;
      if (g2 < gscore[ni]) { gscore[ni] = g2; from[ni] = cur; push(g2 + h(ni), ni); }
    }
  }
  if (found < 0) return { err: 'no route' };
  const cells = []; for (let c = found; c >= 0; c = from[c]) cells.push(c); cells.reverse();
  const pts = [[m.x, m.z], ...cells.slice(1, -1).map(c => [-HALF + (Math.floor(c / GN) + .5) * GS, -HALF + (c % GN + .5) * GS]), [tx, tz]];
  const out = [pts[0]]; let i = 0;
  while (i < pts.length - 1) { let j = pts.length - 1; for (; j > i + 1; j--) if (!segClear(m, pts[i][0], pts[i][1], pts[j][0], pts[j][1], mode, target)) break; out.push(pts[j]); i = j; }
  for (let k = 1; k < out.length; k++) if (segClear(m, out[k - 1][0], out[k - 1][1], out[k][0], out[k][1], mode, target)) return { err: 'no clear route' };
  return { pts: out, cost: pathCost(m, out) };
}

/* ================= Dice, chronicle, messages ================= */
const PIPS = { 1: [[2, 2]], 2: [[1, 1], [3, 3]], 3: [[1, 1], [2, 2], [3, 3]], 4: [[1, 1], [3, 1], [1, 3], [3, 3]], 5: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]], 6: [[1, 1], [3, 1], [1, 2], [3, 2], [1, 3], [3, 3]] };
/* 3D dice that tumble onto the table. Each army has its own dice; the 6 carries its emblem. */
const DICE_EMB = {
  MOTW: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l1.3 3.2v11.6h-2.6V4.7z" fill="currentColor"/><path d="M6.5 16.3h11v1.6h-11z" fill="currentColor"/><path d="M11 17.9h2v3.4h-2z" fill="currentColor"/><circle cx="12" cy="22.4" r="1.3" fill="currentColor"/><path d="M12 6v8.6" stroke="rgba(0,0,0,.35)" stroke-width=".5"/></svg>',
  WH: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7.2 21.5c-2-1.6-3.3-4.2-3.4-6.8l-.4-5c-.1-.9 1.2-1.1 1.4-.2l.8 4.1.4-.1-.6-8.6c-.1-1 1.5-1.1 1.6-.1l.7 7.9h.4l.2-9.7c0-1 1.6-1 1.6 0l.1 9.7h.4l.8-8.6c.1-1 1.6-.9 1.6.1l-.4 8.9h.4l1.3-6.2c.2-1 1.7-.7 1.5.3l-1.4 8.5c-.3 2.7-1.4 5.3-3.4 7z"/></svg>'
};
const FACE_ROT = { 1: 'rotateX(0deg)', 2: 'rotateX(-90deg)', 3: 'rotateY(-90deg)', 4: 'rotateY(90deg)', 5: 'rotateX(90deg)', 6: 'rotateY(180deg)' };
const FACE_POS = { 1: 'translateZ(var(--h))', 2: 'rotateX(90deg) translateZ(var(--h))', 3: 'rotateY(90deg) translateZ(var(--h))', 4: 'rotateY(-90deg) translateZ(var(--h))', 5: 'rotateX(-90deg) translateZ(var(--h))', 6: 'rotateY(180deg) translateZ(var(--h))' };
const diceKey = side => side === 'good' || side === 'evil' ? (G && G.sides[side] ? G.sides[side].key : side) : 'n';
let animDice = true;
function die(v, side, ok) {
  v = Math.max(1, Math.min(6, v || 1));
  const key = diceKey(side), emb = DICE_EMB[key];
  const faces = [1, 2, 3, 4, 5, 6].map(n => `<i class="f" style="transform:${FACE_POS[n]}">${n === 6 && emb ? emb : PIPS[n].map(([x, y]) => `<b style="left:${(x * 25 - 6.5).toFixed(1)}%;top:${(y * 25 - 6.5).toFixed(1)}%"></b>`).join('')}</i>`).join('');
  const tilt = `rotateX(${(-16 + Math.random() * 8 - 4).toFixed(1)}deg) rotateY(${(18 + Math.random() * 10 - 5).toFixed(1)}deg) rotateZ(${(Math.random() * 10 - 5).toFixed(1)}deg)`;
  const spin = `--sx:${(540 + Math.floor(Math.random() * 3) * 180 + Math.random() * 90).toFixed(0)}deg;--sy:${(360 + Math.floor(Math.random() * 3) * 180 + Math.random() * 90).toFixed(0)}deg;--tx:${(-14 - Math.random() * 16).toFixed(0)}px;--dl:${(Math.random() * .15).toFixed(2)}s`;
  return `<span class="dw ${ok === true ? 'ok' : ok === false ? 'no' : ''}" role="img" aria-label="${v}"><span class="cube dk-${key} ${side || ''} ${animDice && !reduce && !FAST ? 'tumbling' : ''}" style="--final:${tilt} ${FACE_ROT[v]};${spin}">${faces}</span></span>`;
}
const rollHTML = g => `<div class="roll"><span class="rl">${esc(g.label)}</span><span class="rd">${g.dice.map((v, i) => die(v, g.side, g.oks ? g.oks[i] : g.ok)).join('')}</span>${g.res ? `<em class="${g.oks ? (g.oks.some(Boolean) ? 'y' : 'n') : g.ok ? 'y' : 'n'}">${esc(g.res)}</em>` : ''}</div>`;
/* rolls of the same kind in a row (e.g. 8 Strikes at the same model) become one line */
function compact(groups) {
  const out = [];
  for (const g of groups) {
    const p = out[out.length - 1];
    if (p && g.dice.length === 1 && p.label === g.label && p.side === g.side && (p.oks || p.dice.length === 1)) {
      if (!p.oks) { p.oks = [p.ok]; p.tally = {}; if (p.res) p.tally[p.res] = 1; }
      p.dice.push(g.dice[0]); p.oks.push(g.ok); if (g.res) p.tally[g.res] = (p.tally[g.res] || 0) + 1;
      p.res = Object.entries(p.tally).map(([k, n]) => `${n}× ${k}`).join(' · ');
    } else out.push(Object.assign({}, g, { dice: g.dice.slice() }));
  }
  return out;
}
let trayGroups = [];
function tray(title, groups, keep, at) {
  if (!groups.length) return;
  at = at || stamp();
  if (isHost()) NET.send({ t: 'tray', title, groups, keep: !!keep, at });
  if (G && !G.training) { rollHist.push({ at, turn: G.turn, ph: G.phase, title, groups: compact(groups) }); if (rollHist.length > 800) rollHist.splice(0, rollHist.length - 800); logViewSoon(); }
  trayGroups = keep ? trayGroups.concat(groups) : groups;
  $('diceTitle').textContent = title; $('diceBody').innerHTML = `<div class="fresh">${compact(trayGroups).map(rollHTML).join('')}</div>`;
  if (!UI.dice && !FAST && !G.training) {
    const last = groups[groups.length - 1], t = $('toast');
    const shown = compact(groups).filter(g => g.dice.length).slice(-3);
    t.innerHTML = `<b>${esc(title)}</b>${shown.map(g => `<span class="tr">${esc(g.label)} ${g.dice.map((v, i) => die(v, g.side, g.oks ? g.oks[i] : g.ok)).join('')}${g.res ? ' <i class="' + ((g.oks ? g.oks.some(Boolean) : g.ok) ? 'y' : 'n') + '">' + esc(g.res) + '</i>' : ''}</span>`).join('') || ' ' + esc(last.label)} <span class="more">show all dice</span>`;
    const cd = $('card'); t.style.bottom = !cd.hidden && innerWidth <= 760 ? (cd.offsetHeight + 72) + 'px' : '';
    t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 5000); $('viewDot').hidden = false;
  }
}
let toastT = 0;
const stamp = () => performance.timeOrigin + performance.now();
function log(t, side) {
  const e = { t, s: side || '', n: (G.logN = (G.logN || 0) + 1), at: stamp(), turn: G.turn, ph: G.phase };
  G.log.unshift(e); if (G.log.length > 150) G.log.length = 150; logHist.push(e); renderLog(); logViewSoon();
}
function renderLog() { const ol = $('logList'); ol.textContent = ''; for (const e of G.log.slice(0, 80)) { const li = document.createElement('li'); li.textContent = e.t; if (e.s) li.className = e.s; ol.appendChild(li); } }
let flashT = 0;
function flash(t) { if (FAST) return; if (isHost() && G && (actor || whoActs() === peerSide())) { NET.send({ t: 'flash', text: t }); return; } const h = $('hint'); h.textContent = t; h.classList.add('bad'); h.classList.remove('off'); clearTimeout(flashT); flashT = setTimeout(() => { h.classList.remove('bad'); h.classList.toggle('off', !UI.hint); renderHint(); }, 2800); }

/* ================= Dialogs ================= */
let pending = null;
$('box').addEventListener('change', e => { const i = e.target; if (i.type !== 'radio' || !/^h\d+$/.test(i.name)) return; const d = i.closest('.hrow') && i.closest('.hrow').querySelector('.hdesc'); if (d) d.textContent = i.value ? HEROIC_TXT[i.value] || '' : ''; });
/* A docked choice: everything above its Confirm row goes into a scrolling body, so the buttons never sit under the row. */
function dockBody() {
  const box = $('box'), kids = [...box.children];
  if (kids.length < 2 || !kids[kids.length - 1].classList.contains('btnrow') || box.querySelector(':scope > .dockbody')) return;
  const body = document.createElement('div'); body.className = 'dockbody';
  kids.slice(0, -1).forEach(k => body.appendChild(k));
  box.insertBefore(body, box.firstChild);
}
function ask(html, owner) { return new Promise(res => { askOwner = owner || 'any'; $('box').innerHTML = html; $('modal').hidden = false; if (G) { $('modal').classList.add('dock'); dockBody(); } pending = res; applyOwner(); const f = $('box').querySelector('button:not([disabled])'); f && f.focus(); }); }
$('box').addEventListener('click', e => {
  const b = e.target.closest('[data-v]'); if (!b || !pending) return;
  const vals = {}; $('box').querySelectorAll('input,select').forEach(i => { if (i.type === 'radio') { if (i.checked) vals[i.name] = i.value; else if (!(i.name in vals)) vals[i.name] = ''; return; } vals[i.name || i.id] = i.type === 'checkbox' ? i.checked : i.value; });
  const p = pending; pending = null; $('modal').hidden = true; p({ v: b.dataset.v, vals });
});
/* Fate is optional: a human player is asked before each Fate roll; the NPC always spends it.
   what: 'hero' (his own Wound), 'mount' (the Mount's Fate) or 'rider' (Horse Lord: his own Fate to save his Mount). */
async function askFate(t, what) {
  if (isAI(t.side) || window.WT_TEST_FATE === 'auto') return true;
  const onMount = what !== 'hero', pts = what === 'mount' ? t.mount.F : t.F, wl = onMount ? t.mount.w : t.w;
  const whom = onMount ? `${esc(nm(t))}’s ${esc(MOUNTS[t.mount.key].naam)}` : esc(nm(t));
  const r = await ask(`<h3>Spend Fate?</h3><p>${whom} is about to suffer a Wound (${wl} Wound${wl === 1 ? '' : 's'} left).</p>
    <p>Spend a Fate point${what === 'rider' ? ` of ${esc(nm(t))}’s own (Horse Lord)` : ''} and roll a D6: on a 4+ the Wound is prevented. (${pts} Fate left)</p>
    <div class="btnrow"><button class="seal" data-v="y">Yes, roll Fate</button><button data-v="n">No, take the Wound</button></div>`, t.side);
  if (r.v !== 'y') log(`${nm(t)} does not spend Fate.`, t.side);
  return r.v === 'y';
}
/* I am the Master (Azog): when he strikes an enemy Hero he may choose to use it; the NPC always does */
async function chooseMaster(w, t) {
  if (w.uid !== 'azog' || !isHero(t) || w.side === t.side) return false;
  if (isAI(w.side)) return true;
  const r = await ask(`<h3>I am the Master</h3><p>${esc(nm(w))} strikes ${esc(nm(t))}. Use <b>I am the Master</b>? A natural 3+ on the To Wound roll always wounds, whatever the Defence.</p><div class="btnrow"><button class="seal" data-v="y">Yes</button><button data-v="n">No</button></div>`, w.side);
  return r.v === 'y';
}
/* For the Shire! (TTA, Merry and Pippin of The Fellowship): within 3" of Boromir they may spend his Might points as if they were their own. */
const mightDonor = m => { if (!flag(m, 'forTheShire')) return m; const b = alive(m.side).find(o => o.uid === 'boromir' && edge(o, m) <= 3); return b && might(b) > 0 ? b : m; };
async function askMight(m, roll, need, label) {
  // Legolas cannot use Gimli's Might for To Hit, To Wound or In The Way Tests of a shot: only his own counts
  if (G.phase === 'shoot' && passOn(m) && m.pass.uid === 'gimli' && passLeft(m, 'M') > 0) {
    const his = passLeft(m, 'M'), p = m.pass; m.pass = null; m.M -= his; const M = m.M;
    try { return await askMight(m, roll, need, label); } finally { m.pass = p; p.own.M -= M - m.M; m.M += his; }
  }
  if (!isHero(m) || roll >= need || need > 6) return roll;
  const gap = need - roll, pay = mightDonor(m); if (gap > might(pay)) return roll;
  if (isAI(m.side)) { if (window.AI && AI.might(m, roll, need, label)) { spendMight(pay, gap); log(`${nm(m)} spends ${gap} Might${pay !== m ? ` (Boromir's Might, For the Shire!)` : ''}.`, m.side); return roll + gap; } return roll; }
  const r = await ask(`<h3>Spend Might?</h3><p>${esc(nm(m))} – ${esc(label)}: rolled <b>${roll}</b>, needs <b>${need}</b>.</p>
    <p>Spend ${gap} Might to succeed? (${mightTxt(pay)}${pay !== m ? ', Boromir’s Might' : ''})</p><div class="btnrow"><button class="seal" data-v="y">Yes, ${gap} Might</button><button data-v="n">No</button></div>`, m.side);
  if (r.v === 'y') { spendMight(pay, gap); log(`${nm(m)} spends ${gap} Might${pay !== m ? ' (Boromir’s, For the Shire!)' : ''}.`, m.side); return roll + gap; }
  return roll;
}

/* ================= Courage ================= */
function sarumanSees(m) { const s = alive('evil').find(o => o.uid === 'saruman'); return s && s !== m && canSee(m, s); }
/* Crown of Morgul: an enemy within 6" of the Witch-king wearing it, or charging him, cannot pass Courage Tests automatically */
const crownBlocks = (m, vs) => alive(other(m.side)).some(w => flag(w, 'crown') && (edge(w, m) <= 6 || vs === w));
/* Bodyguard: the Hero this model guards is the General, or, if he is of another people (Eorl, for the Citadel Guard in Fields of Celebrant), the Hero of
   the highest Heroic Tier who shares its Faction keyword */
const guardedHero = m => {
  const gen = G.models[G.sides[m.side].general], shares = o => ['Gondor', 'Rohan'].some(k => kwHas(m, k) && kwHas(o, k));
  if (!gen || armyOf(m) !== 'FC' || shares(gen)) return gen;
  return G.models.filter(o => o.side === m.side && isHero(o) && shares(o)).sort((a, b) => TIERS[b.tier].rank - TIERS[a.tier].rank)[0] || null;
};
function courageAuto(m, why, vs) {
  const side = m.side;
  if (crownBlocks(m, vs)) return G.passed[m.id + why] ? 'already passed this turn' : '';
  if (flag(m, 'fearless') || m.fx.enrage) return 'Fearless';
  if (m.st.farCharge) return 'Faramir’s Charge';
  if (lordsWill(m)) return 'His lord’s will';
  // Bodyguard (Beregond): while the General he guards is alive, he passes every Courage Test (TTA: same Faction as the General)
  const guarded = flag(m, 'bodyguard') ? guardedHero(m) : null; if (guarded && guarded.alive && !hiddenM(guarded) && guarded !== m) return 'Bodyguard';
  // Aura of Command: the caster and friends within 6"
  const aura = G.powers.find(p => p.key === 'aura' && G.models[p.caster].alive && G.models[p.caster].side === side && edge(G.models[p.caster], m) <= 6);
  if (aura) return 'Aura of Command';
  // Lead through fear (Minas Morgul): Orcs within 3" of a friendly Spirit charge Terror models without fear
  if (why === 'terror' && armyOf(m) === 'MM' && kwHas(m, 'Orc') && alive(side).some(o => o !== m && kwHas(o, 'Spirit') && edge(o, m) <= 3)) return 'Lead through fear';
  if (flag(m, 'nest') && liveProps().some(o => o.kind === 'nest' && o.owner === side && Math.hypot(o.x - m.x, o.z - m.z) - o.r - m.r <= 3)) return 'Fearless near its Nest';
  if (hoardGold(m) >= 4) return 'Fearless (the Dragon’s Hoard)';
  if (why === 'terror' && G.fx.durburz === side && mGoblin(m) && alive(side).some(d => flag(d, 'durburz') && edge(d, m) <= 6)) return 'Durbûrz’s Will';
  if (m.fx.meat) return 'Fearless (meat’s back on the menu)';
  if (m.st.ringDrag && why === 'terror') return 'Sauron’s Will';
  if (m.fx.hymn) return 'Hymn of Elbereth';
  if (mGoblin(m) && alive(side).some(b => flag(b, 'goblinMastery') && edge(b, m) <= 6)) return 'Goblin Mastery';
  const fury = G.powers.find(p => POWERS[p.key].kw && G.models[p.caster].alive && G.models[p.caster].side === side && kwHas(m, POWERS[p.key].kw) && edge(G.models[p.caster], m) <= 6);
  if (fury) return POWERS[fury.key].naam;
  if (side === 'good' && G.sides.good.key === 'MOTW' && alive('good').some(o => o.uid === 'aragorn')) return 'This day we fight!';
  if (kwHas(m, 'Dunland') && alive(side).some(o => o.uid === 'oathmaker' && edge(o, m) <= 6)) return 'Bloodoath';
  if (G.sides[side].key === 'FI' && alive(side).some(o => o.uid === 'theodred' && !hiddenM(o))) return 'Protect the Prince';   // Fords of Isen: everyone is his Sworn Protector
  if (flag(m, 'sworn') && alive().some(o => armySide(o) === side && o.uid === flag(m, 'sworn') && !hiddenM(o))) return 'Sworn Protector';   // Raza, while Suladân lives
  if (hurinGuarded(m)) return 'In Defence of the King';
  if (armyOf(m) === 'GE' && kwHas(m, 'Rohan')) { if (m.uid === 'eomer') return 'Fear no enemy'; const eo = alive(side).find(o => o.uid === 'eomer' && !hiddenM(o)); if (eo && canSee(m, eo)) return 'Fear no enemy'; }
  if (G.passed[m.id + why]) return 'already passed this turn';
  return '';
}
/* Birth of an Alliance (Fields of Celebrant): +1 to Courage and Intelligence Tests within 6" of both a friendly Rohan Hero and a friendly Gondor Hero */
const alliance = m => armyOf(m) === 'FC' && ['Rohan', 'Gondor'].every(k => alive(m.side).some(o => isHero(o) && kwHas(o, k) && !hiddenM(o) && edge(o, m) <= 6)) ? 1 : 0;
function courageBonus(m, why) {
  const side = m.side; let bonus = alliance(m);
  if (m.gob && isCav(m)) bonus++;   // Lethal Union
  if (side === 'good' && G.sides[side].key === 'NUM' && kwHas(m, 'Númenor')) bonus++;   // The Resolve of Men (Numenor): +1 to Courage Tests
  // Ursine Fury: this turn a charge on a Terror model costs -1 on the Courage Test
  if (why === 'terror' && G.sides[other(side)] && G.sides[other(side)].ursine === G.turn) bonus--;
  if (alive(side).some(o => o.gear.horn && edge(o, m) <= 24)) bonus++;
  if (alive(other(side)).some(o => o.hornBlown === G.turn && edge(o, m) <= 24)) bonus--;   // Horn of the Hammerhand (Erkenbrand)
  if (side === 'evil' && G.sides.evil.key === 'WH' && sarumanSees(m)) bonus++;
  if (G.sides[side].key === 'RIV') bonus++; // Protection of Imladris
  if (why === 'terror' && flag(m, 'steely')) bonus += 2;   // Steely Nerve (Watchers of Kârna)
  if (why === 'terror' && flag(m, 'boldest')) bonus += 2;   // Boldest of the Bold (Cirion): +2 to a Courage Test to Charge a Terror model
  // Drums in the Deep (the Depths of Moria army, or a Drum being played) and Harbinger of Evil; penalties of this kind do not stack
  if (mGoblin(m) && (drumsDeep(side) || liveProps().some(o => o.kind === 'drum' && o.owner === side && drumPlaying(o)))) bonus++;
  if (gundabadHorn(side) && kwHas(m, 'Gundabad')) bonus += 2;   // The Horn of Gorgoroth
  const pen = G.powers.some(p => p.key === 'dismay' && G.models[p.caster].side !== side && G.models[p.caster].alive && edge(G.models[p.caster], m) <= 6)
    || drumsDeep(other(side)) || liveProps().some(o => o.kind === 'drum' && o.owner !== side && drumPlaying(o))
    || (!flag(m, 'harbinger') && alive(other(side)).some(h => flag(h, 'harbinger') && edge(h, m) <= flag(h, 'harbinger')))   // a Harbinger ignores enemy Harbingers
    || eyeNear(m);   // The Great Eye (Army of the Great Eye)
  if (gundabadHorn(other(side))) bonus -= 2;   // The Horn of Gorgoroth: -2, not cumulative with the penalties of 1 above
  else if (pen) bonus--;
  return bonus;
}
/* Riches Beyond Renown (the Golden King): when an enemy Hero within 12" and in his sight takes a Courage Test he may spend Will points,
   after seeing the roll, each one lowering the test by 1. He spends just enough to make a passed test fail. Returns the points spent. */
async function richesBeyond(m, tot, need, groups) {
  if (!isHero(m) || tot < need) return 0;
  const g = alive(other(m.side)).find(o => flag(o, 'riches') && will(o) > 0 && edge(o, m) <= 12 && canSee(o, m));
  if (!g) return 0;
  const k = tot - need + 1; if (k > will(g)) return 0;
  let go;
  if (isAI(g.side)) go = k <= 2 || (k <= 3 && (m.general || flag(m, 'terror')));
  else go = (await ask(`<h3>${esc(nm(g))}: Riches Beyond Renown</h3><p>${esc(nm(m))} passes a Courage Test by ${k - 1}. Spend ${k} Will point${k > 1 ? 's' : ''} (${will(g)} left) to make it fail? He may still spend Might or Will to recover.</p><div class="btnrow"><button class="seal" data-v="y">Spend ${k} Will</button><button data-v="n">No</button></div>`, g.side)).v === 'y';
  if (!go) return 0;
  spendWill(g, k); groups.push({ label: `Riches Beyond Renown: ${nm(g)} spends ${k} Will (-${k})`, side: g.side, dice: [] });
  log(`Riches Beyond Renown: ${nm(g)} spends ${k} Will to shake ${nm(m)}’s nerve.`, g.side);
  return k;
}
/* Sigils of Defiance: the War Mûmak that bears them (an upgrade, or the Royal War Mûmak) */
const sigilsOn = b => !!(b && (flag(b, 'sigils') || (b.bup && b.bup.sigils)));
async function courage(m, why, groups, opt = {}) {
  const side = m.side;
  const autoWhy = opt.resolve ? 'Heroic Resolve' : courageAuto(m, why, opt.vs);
  if (autoWhy) { groups.push({ label: `Courage ${nm(m)}: ${autoWhy}`, side, dice: [], ok: true, res: 'passed' }); return true; }
  const bonus = courageBonus(m, why) + (opt.mod || 0);
  const r = [d6(), d6()]; let reroll = '';
  if (G.sides[side].key === 'LA' && r.includes(1)) { for (let i = 0; i < 2; i++) if (r[i] === 1) r[i] = d6(); reroll = ', 1s re-rolled'; }
  const need = S(m).c;
  // Faithful Servant: on Snowmane, Théoden re-rolls a failed Courage Test to Charge a Terror model
  if (why === 'terror' && flag(m, 'faithful') && r[0] + r[1] + bonus < need) { groups.push({ label: `Faithful Servant: ${nm(m)} re-rolls`, side, dice: r.slice() }); r[0] = d6(); r[1] = d6(); reroll += ', re-rolled'; }
  let tot = r[0] + r[1] + bonus, used = '';
  tot -= await richesBeyond(m, tot, need, groups);   // the Golden King may spend Will to lower an enemy Hero's test
  if (tot < need && isHero(m)) {
    const gap = need - tot, woe = flag(m, 'willOfEvil'), wAv = woe ? castWill(m) : will(m);
    // a Ringwraith spends Might first and never its last Will point (Will of Evil: at 0 Will it is banished)
    if (gap <= wAv + might(m)) { const wv = woe ? Math.max(0, gap - might(m)) : Math.min(gap, will(m)); spendWill(m, wv); spendMight(m, gap - wv); tot += gap; used = ` (+${[wv ? wv + ' Will' : '', gap - wv ? (gap - wv) + ' Might' : ''].filter(Boolean).join(', ')})`; }
  }
  const ok = tot >= need;
  groups.push({ label: `Courage ${nm(m)} ${need}+${bonus ? (bonus > 0 ? ' +' + bonus : ' ' + bonus) : ''}${used}${reroll}`, side, dice: r, ok, res: ok ? 'passed' : 'failed' });
  if (ok) G.passed[m.id + why] = 1;
  return ok;
}

/* ================= Wounds ================= */
function woundNeed(s, d) { const k = d - s; if (k <= -2) return [3]; if (k <= 0) return [4]; if (k <= 2) return [5]; if (k <= 4) return [6]; if (k === 5) return [6, 4]; if (k === 6) return [6, 5]; if (k === 7) return [6, 6]; return null; }
function partD(t, part) { if (part === 'pass' && passOn(t)) return passD(t.pass); if (part === 'howdah') return t.howdah.d; if (part === 'mount') return MOUNTS[t.mount.key].d + (t.gob && t.gob.sh ? 1 : 0) + (t.fx.shieldwall && flag(t, 'gleaming') ? 1 : 0); let d = S(t).d; if (t.fx.shieldwall) d += 1; return d; }
/* Poisoned Attacks: re-roll To Wound rolls of a natural 1 (with a bow only for Poisoned Attacks (bow); a blowpipe is always poisoned);
   with the Betrayer's Master of Poisons active within 6" they re-roll every failed To Wound roll instead */
function poisonNow(o) {
  const src = o.src, p = flag(src, 'poisoned'), mis = o.shot ? MISSILES[src.gear.missile] : null;
  return !!((p === 'all' && (o.strike || o.shot)) || (p === 'bow' && mis && mis.bow) || (mis && mis.poison));
}
const poisonMastered = m => alive(m.side).some(b => b.fx.poisons && edge(b, m) <= 6);
async function woundRoll(o) {
  // Piercing Talons (War Bat): +1 To Wound when making Strikes in a turn in which it Charges
  if (o.strike && o.src && flag(o.src, 'piercingTalons') && o.src.st.charged) o.mod = (o.mod || 0) + 1;
  if (window.__wounds) window.__wounds.push({ src: o.src ? o.src.id : null, str: o.str, tgt: o.tgt ? o.tgt.id : null, mod: o.mod || 0 });   // read-only test hook
  const { tgt } = o; const part = o.part || 'rider';
  if (o.strike && o.src && o.src.priceGrief) o.failReroll = true;   // The Price of Grief (Éomer)
  if (o.strike && o.src && o.src.st.charged && isCav(o.src) && G.sides[o.src.side].eorl === G.turn) o.failReroll = true;   // The Charge of Eorl (Fields of Celebrant)
  if (o.strike && o.src && o.src.st.charged && armyOf(o.src) === 'GE' && kwHas(o.src, 'Gondor')) o.natReroll = true;   // Ride of Dol Amroth (The Grief of Éomer)
  if (o.strike && o.src && armyOf(o.src) === 'FC' && kwHas(o.src, 'Gondor') && byObjective(o.src)) o.natReroll = true;   // Gondor's Last Defence (Fields of Celebrant)
  if (o.strike && o.src && flag(o.src, 'recklessCharge') && o.src.st.charged) o.failReroll = true;   // Reckless Charge (Théodred)
  // I shall kill you if you touch him (Éowyn): re-roll 1s near Théoden, and every failed roll against the model that slew him
  if (o.strike && o.src && flag(o.src, 'touchHim')) {
    if (alive(o.src.side).some(t => t.uid === 'theoden' && edge(t, o.src) <= 3)) o.natReroll = true;
    const th = slainTheoden(o.src.side); if (th && th.slayer === tgt.id) o.failReroll = true;
  }
  if (o.strike && o.src && o.src.uid === 'azog' && armyOf(o.src) === 'GUN' && kwHas(tgt, 'Erebor')) o.failReroll = true;   // "Here ends your filthy bloodline!"
  if (o.strike && o.src && gifted(o.src, 'merry_fp', 'pippin_fp')) o.failReroll = true;   // Daggers of the Noldorin
  // Protect the little ones!: Boromir re-rolls failed To Wound rolls in Strikes within 3" of a friendly Fellowship Hobbit
  if (o.strike && o.src && o.src.uid === 'boromir' && hobbitNear(o.src)) o.failReroll = true;
  // The Bond of Fellowship: a Fellowship model within 3" of another friendly Fellowship model re-rolls a single failed To Wound roll in Strikes
  if (o.strike && o.src && o.src.side !== tgt.side && !o.once && armyOf(o.src) === 'FP' && G.models.some(f => f !== o.src && f.alive && f.side === o.src.side && armyOf(f) === 'FP' && edge(f, o.src) <= 3)) o.once = { why: 'The Bond of Fellowship', used: 0 };   // The Price of Grief: Éomer re-rolls all failed To Wound rolls in Strikes
  if (o.src && o.src.side !== tgt.side) {
    if (poisonNow(o)) { if (poisonMastered(o.src)) o.failReroll = true; else o.natReroll = true; }
    // Bring the City to its Knees (Legions of Mordor): friendly Heroes re-roll natural 1s To Wound in Strikes against enemy Heroes
    if (o.strike && isHero(o.src) && isHero(tgt) && armyOf(o.src) === 'LOM') o.natReroll = true;
  }
  // Strength of Brotherhood (Elladan / Elrohir): within 3″ of his brother, re-roll natural 1s To Wound when making Strikes
  if (o.strike && o.src && flag(o.src, 'twin') && alive(o.src.side).some(b => b.uid === flag(o.src, 'twin') && edge(b, o.src) <= 3)) o.natReroll = true;
  const durtuz = !!(o.strike && o.src && flag(o.src, 'durtuz') && isHero(tgt));   // Durtuz: a natural 5+ always wounds a Hero
  const blades = !o.useStr && o.strike && o.src && flag(o.src, 'blades');   // Blades of the Dead: Defence counts as 10 minus Courage
  const D = o.useStr ? (part === 'mount' ? MOUNTS[tgt.mount.key].s : isCav(tgt) ? U(tgt).stats[3] + (tgt.fx.enrage ? 2 : 0) : S(tgt).s)
    : blades ? Math.max(1, 10 - (part === 'mount' ? MOUNTS[tgt.mount.key].c + (tgt.mount.drained || 0) : flag(tgt, 'steely') ? Math.min(5, S(tgt).c) : bolCourage(tgt))) : partD(tgt, part);   // Steely Nerve: Blades of the Dead treat a Watcher's Courage as 5+
  let need = woundNeed(o.str, D);
  if (need && o.iAmTheMaster) need = [3];   // I am the Master (Azog): a natural 3+ always wounds a Hero
  if (need && o.anduril) need = need.length > 1 || need[0] > 4 ? [4] : need;
  if (!need) { o.groups.push({ label: `${o.label}: S${o.str} vs D${D}${blades ? ' (Blades of the Dead)' : ''}`, side: 'n', dice: [], ok: false, res: 'cannot wound' }); return false; }
  const hd = part === 'rider' && tgt.fx.hdefence && G.phase === 'fight';
  const rollOne = async n => {
    let v = d6(); if (o.natReroll && v === 1) v = d6();
    if (o.failReroll && Math.min(6, v + (o.mod || 0)) < n) v = d6();
    if (o.once && !o.once.used && Math.min(6, v + (o.mod || 0)) < n) { o.once.used = 1; o.groups.push({ label: `${o.once.why}: ${nm(o.src)} re-rolls a ${Math.min(6, v + (o.mod || 0))} To Wound`, side: o.src.side, dice: [] }); v = d6(); }
    const nat = v; v = Math.min(6, v + (o.mod || 0));
    if (o.src && isHero(o.src) && !o.noMight && !hd && v < n) v = await askMight(o.src, v, n, 'To Wound roll');
    return { v, nat };
  };
  const a = await rollOne(need[0]); const dice = [a.v]; let ok = hd ? a.nat === 6 : a.v >= need[0];
  // (Heroic Defence, Rules Manual, overrides any special rule: only a natural 6 wounds, so Durtuz applies only when hd is off)
  if (durtuz && !hd && a.nat >= 5) { ok = true; o.groups.push({ label: `Durtuz: a natural ${a.nat} always wounds a Hero`, side: o.src.side, dice: [] }); }
  else if (ok && need[1]) { const b = await rollOne(need[1]); dice.push(b.v); ok = hd ? b.nat === 6 : b.v >= need[1]; }
  const modTxt = !hd && o.mod ? `, ${o.mod > 0 ? '+' : ''}${o.mod} already added to the dice` : '';
  o.groups.push({ label: `${o.label}${blades ? ` (Blades of the Dead: D${D})` : ''} (${hd ? 'natural 6 only' : need.join('/') + '+'}${modTxt})`, side: o.src ? o.src.side : 'n', dice, ok, res: ok ? 'wound' : 'no wound' });
  if (ok && o.strike && o.src && flag(o.src, 'udun') && !flag(tgt, 'fireImmune')) tgt.st.udun = 1;
  if (ok) await wound(tgt, part, o.src, o.groups, { slay: o.slay, morgul: o.morgul });
  // Crown of Morgul: on the turn his blade burns, any model Wounded by the Witch-king's Strikes is Set Ablaze
  if (ok && o.strike && o.src && o.src.crownLit === G.turn && tgt.alive && !tgt.ablaze) {
    if (flag(tgt, 'fireImmune')) o.groups.push({ label: `${nm(tgt)}: immune to fire`, side: tgt.side, dice: [] });
    else { tgt.ablaze = 1; log(`${nm(tgt)} is Set Ablaze by the Witch-king’s burning blade.`, o.src.side); }
  }
  if (ok && o.mult > 1 && tgt.alive) { o.groups.push({ label: `Missing Scale: ${o.mult} Wounds in all`, side: 'n', dice: [] }); log(`The shot finds the missing scale: ${nm(tgt)} suffers ${o.mult} Wounds.`, o.src ? o.src.side : ''); for (let k = 1; k < o.mult && tgt.alive; k++) await wound(tgt, part, o.src, o.groups); }
  if (ok && o.src && G.phase === 'fight' && o.src.side !== tgt.side) { if (flag(o.src, 'deathTouch')) await deathTouch(tgt, o.groups); else if (flag(tgt, 'deathTouch')) await deathTouch(o.src, o.groups); }
  if (ok && o.strike && o.src && flag(o.src, 'murderous') && !tgt.alive) o.src.st.murder = (o.src.st.murder || 0) + 1;
  if (ok && o.strike && o.src && (flag(o.src, 'mightyBlow') || o.mighty) && tgt.alive) { o.groups.push({ label: 'Mighty Blow: a second Wound', side: 'n', dice: [] }); await wound(tgt, part, o.src, o.groups); }
  // Cleaving Blow: a natural 6 To Wound in a Strike does 2 Wounds; Elfbane (and other Banes): D3 Wounds on that race
  if (ok && o.cleave && a.nat === 6 && tgt.alive) { o.groups.push({ label: 'Cleaving Blow: a natural 6 – a second Wound', side: 'n', dice: [] }); await wound(tgt, part, o.src, o.groups); }
  if (ok && o.bane && part === 'rider' && tgt.alive) { const n = d3(); o.groups.push({ label: `${o.bane === true ? U(o.src).flags.bane : o.bane}bane: ${n} Wound${n > 1 ? 's' : ''} in all`, side: o.src.side, dice: [n] }); for (let k = 1; k < n && tgt.alive; k++) await wound(tgt, part, o.src, o.groups); }
  if (ok && o.strike && o.src && flag(o.src, 'venom') && tgt.alive) (o.src.st.venom = o.src.st.venom || []).push(tgt.id);
  if (ok && o.trollSpear && a.nat === 6 && tgt.alive) { o.groups.push({ label: 'Troll spear: a natural 6 – a second Wound', side: 'n', dice: [] }); await wound(tgt, part, o.src, o.groups); }
  if (o.guthwine && a.nat === 6 && !o.extra && tgt.alive) await woundRoll(Object.assign({}, o, { extra: 1, part: part === 'mount' && !tgt.mount ? 'rider' : part, label: o.label + ' (Gúthwinë)' }));
  return ok;
}
async function wound(t, part, src, groups, opt = {}) {
  if (!t.alive) return;
  if (part === 'pass') { if (passOn(t)) await woundPassenger(t, src, groups, opt); return; }
  if (part === 'howdah') {
    if (!t.howdah || t.howdah.w <= 0) return;
    t.howdah.w--; log(`The Howdah of ${nm(t)} is struck (${t.howdah.w} Wound${t.howdah.w === 1 ? '' : 's'} left).`, t.side); G.ver++;
    if (t.howdah.w <= 0) await howdahGone(t, groups);
    return;
  }
  if (part === 'mount' && isCav(t)) {
    // Home of the Horse Lords (Kingdom of Rohan army bonus): friendly models pass the Horse Lord roll on a natural 5+
    if (flag(t, 'horseLord')) { const hl = armyOf(t) === 'KR' ? 5 : 6, r = d6(); groups.push({ label: 'Horse Lord', side: t.side, dice: [r], ok: r >= hl, res: r >= hl ? 'ignored' : '' }); if (r >= hl) return; }
    const mk = MOUNTS[t.mount.key];
    for (;;) {
      const pool = t.mount.F > 0 ? 'mount' : flag(t, 'horseLord') && t.F > 0 ? 'rider' : null; if (!pool) break;
      if (!(await askFate(t, pool))) break;
      if (pool === 'mount') t.mount.F--; else t.F--;
      let f = d6(); if (flag(t, 'narya') && f < 4) f = d6();
      const ok = f >= 4; groups.push({ label: `Fate for ${mk.naam}`, side: t.side, dice: [f], ok, res: ok ? 'saved' : 'failed' }); if (ok) return;
    }
    t.mount.w = opt.morgul ? 0 : t.mount.w - 1;
    if (t.mount.w <= 0) { t.mount.alive = 0; log(`${nm(t)}'s ${mk.naam} is slain.`, t.side); await thrown(t, groups); }
    return;
  }
  // Master of the Dark Wild: before Fate, on a 2+ a friendly Beast within 2" may take the Wound instead
  if (flag(t, 'darkWild') && !opt.passed) {
    const bs = alive(t.side).filter(o => o !== t && kwHas(o, 'Beast') && edge(o, t) <= 2);
    if (bs.length) {
      const r = d6(), ok = r >= 2;
      groups.push({ label: `Master of the Dark Wild: ${nm(t)}`, side: t.side, dice: [r], ok, res: ok ? 'a Beast may take the Wound' : 'he takes it' });
      if (ok) {
        let b = null;
        if (isAI(t.side)) b = window.AI && AI.darkWild ? AI.darkWild(t, bs) : null;
        else { const q = await ask(`<h3>Master of the Dark Wild</h3><p>${esc(nm(t))} is about to suffer a Wound. A friendly Beast within 2″ may take it instead.</p><div class="btnrow col">${bs.map(o => `<button data-v="${o.id}">${esc(nm(o))} · ${o.w} Wound${o.w > 1 ? 's' : ''} left</button>`).join('')}<button class="seal" data-v="n">${esc(nm(t).split(' ')[0])} takes it</button></div>`, t.side); b = q.v === 'n' ? null : G.models[+q.v] || null; }
        if (b && b.alive) { log(`Master of the Dark Wild: ${nm(b)} takes the Wound meant for ${nm(t)}.`, t.side); return wound(b, 'rider', src, groups, { passed: 1 }); }
      }
    }
  }
  // "Come here maggot!" (Goroth): before Fate, on a 2+ a friendly Mordor Orc within 1" takes the Wound instead
  if (flag(t, 'maggot') && !opt.passed && part !== 'mount') {
    const os = alive(t.side).filter(o => o !== t && kwHas(o, 'Mordor Orc') && edge(o, t) <= 1);
    if (os.length) {
      const r = d6(), ok = r >= 2;
      groups.push({ label: `“Come here maggot!”: ${nm(t)} (2+)`, side: t.side, dice: [r], ok, res: ok ? 'an Orc takes the Wound' : 'he takes it' });
      if (ok) {
        let b = null;
        if (isAI(t.side)) b = os.slice().sort((x, y) => isHero(x) - isHero(y) || x.w - y.w)[0];
        else { const q = await ask(`<h3>“Come here maggot!”</h3><p>${esc(nm(t))} is about to suffer a Wound. A friendly Mordor Orc within 1″ may take it instead.</p><div class="btnrow col">${os.map(o => `<button data-v="${o.id}">${esc(nm(o))}</button>`).join('')}<button class="seal" data-v="n">Goroth takes it</button></div>`, t.side); b = q.v === 'n' ? null : G.models[+q.v] || null; }
        if (b && b.alive) { log(`“Come here maggot!”: ${nm(b)} takes the Wound meant for ${nm(t)}.`, t.side); return wound(b, 'rider', src, groups, { passed: 1 }); }
      }
    }
  }
  if (greatResilience(t, groups)) return;
  while (t.F > 0) {
    if (!(await askFate(t, 'hero'))) break;
    t.F--; let f = d6(); if (flag(t, 'narya') && f < 4) f = d6();
    if (f < 4 && (flag(t, 'nenya') || flag(t, 'vilya'))) { groups.push({ label: `${flag(t, 'vilya') ? 'Vilya' : 'Nenya'}: ${nm(t)} re-rolls Fate`, side: t.side, dice: [f] }); f = d6(); }
    if (f === 1 && t.gear.mithril) { groups.push({ label: `Mithril Coat: ${nm(t)} re-rolls a Fate roll of 1`, side: t.side, dice: [f] }); f = d6(); }
    if (f < 4) f = await askMight(t, f, 4, 'Fate roll');
    const ok = f >= 4; groups.push({ label: `Fate ${nm(t)}`, side: t.side, dice: [f], ok, res: ok ? 'saved' : 'failed' });
    if (ok) { log(`${nm(t)} escapes a Wound thanks to Fate.`, t.side); return; }
  }
  // Eternal Willpower (the Undying): his Will points can be spent as Fate points (never the last one: Will of Evil)
  while (flag(t, 'eternalWill') && t.W > 1 && t.w <= 1 && (isAI(t.side) || window.WT_TEST_FATE === 'auto' || (await ask(`<h3>Eternal Willpower</h3><p>${esc(nm(t))} is about to suffer a Wound. Spend a Will point as a Fate point (${t.W} Will left)?</p><div class="btnrow"><button class="seal" data-v="y">Spend Will (4+ saves)</button><button data-v="n">No</button></div>`, t.side)).v === 'y')) {
    t.W--; const f = d6(), ok = f >= 4;
    groups.push({ label: `Eternal Willpower ${nm(t)} (Will as Fate)`, side: t.side, dice: [f], ok, res: ok ? 'saved' : 'failed' });
    if (ok) { log(`${nm(t)} spends Will as Fate and escapes a Wound (Eternal Willpower).`, t.side); return; }
  }
  // Sigils of Defiance: the Mûmak and the models in its Howdah prevent a Wound on a natural 6
  if (sigilsOn(t) || (t.on != null && sigilsOn(G.models[t.on]))) { const r = d6(); groups.push({ label: `Sigils of Defiance ${nm(t)}`, side: t.side, dice: [r], ok: r === 6, res: r === 6 ? 'prevented' : 'wounded' }); if (r === 6) { log(`Sigils of Defiance: the Wound on ${nm(t)} is prevented.`, t.side); return; } }
  // Raise the Banners, the Banner of Angmar: Gundabad models ignore a Wound on a natural 6; Berserkers pass Oblivious to Pain on a 5+ instead
  const angmar = raisedBanner(t.side, 'angmar') && kwHas(t, 'Gundabad');
  if (flag(t, 'oblivious') || angmar) { const r = d6(), n = angmar && t.uid === 'gundabad_berserker' ? 5 : 6, ok = r >= n; groups.push({ label: `${flag(t, 'oblivious') ? 'Oblivious to Pain' : 'The Banner of Angmar'} ${nm(t)}`, side: t.side, dice: [r], ok, res: ok ? 'ignored' : 'wounded' }); if (ok) return; }
  // Plenty of Orcs: the Great Beast's Commander losing his last Wound while riding it costs the Howdah a Wound instead
  if (flag(t, 'plentyOrcs') && t.on != null && t.w <= 1) { const b = G.models[t.on]; if (b && b.alive && b.howdah && b.howdah.w > 0) { log(`Plenty of Orcs: another Orc takes command; the Howdah of ${nm(b)} suffers the Wound.`, t.side); return wound(b, 'howdah', src, groups); } }
  t.w--; t.lost++;
  if (t.uid === 'saruman') for (const o of alive(t.side)) unmask(o, 'is betrayed by the Wound Saruman suffers');
  if (t.gob && t.w > 0) await marauderLoss(t);
  if (opt.slay && t.w > 0) { log(`${nm(t)} cannot survive the Wound and is slain outright.`, t.side); t.lost += t.w; t.w = 0; }
  if (opt.morgul && t.w > 0) { log(`The Morgul Blade: ${nm(t)} loses all remaining Wounds.`, t.side); t.lost += t.w; t.w = 0; }
  if (t.w <= 0) {
    if (src) src.kills++;
    if (src && src.alive && chalFoe(src, t) && src.M < (U(src).mwf || [0])[0]) { src.M++; log(`${nm(src)} wins the Heroic Challenge and regains a Might point.`, src.side); }
    if (src && src.alive && t.general && G.phase === 'fight' && flag(src, 'generalHunter') && src.M < (U(src).mwf || [0])[0]) { src.M++; log(`General Hunter: ${nm(src)} slays the enemy General and regains a Might point.`, src.side); }
    if (src && src.alive && src.side !== t.side && G.phase === 'fight' && G.sides[src.side].key === 'DN') hoardRoll(src, groups);
    // Power from Death (Muzgûr) and Essence Leech (Khamûl): slaying an enemy in Combat gives back a Will point spent earlier
    if (src && src.alive && src.side !== t.side && G.phase === 'fight' && (flag(src, 'powerDeath') || flag(src, 'essenceLeech')) && src.W < (U(src).mwf || [0, 0])[1]) { src.W++; log(`${flag(src, 'powerDeath') ? 'Power from Death' : 'Essence Leech'}: ${nm(src)} regains a Will point.`, src.side); }
    if (src && src.alive && t.general && flag(src, 'herald')) src.heraldWon = 1;   // Herald of Victory: a 6" banner from now on
    goldDeath(t, src);
    if (src) t.slayer = src.id;   // Unbreakable Bond: the model that slew him is noted
    if (src && src.uid === 'bolg' && src.side !== t.side && G.phase === 'fight') src.deathN = (src.deathN || 0) + 1;   // The Bringer of Death: Bolg counts the enemies he kills in Combat
    kill(t);
    if (t.mount && t.mount.alive && MOUNTS[t.mount.key].unit) await mountLoosesRider(t, groups);   // the rider is slain: his Great Eagle may stay and fight
    for (const n of G.models.filter(o => o.alive && o.st.passDue)) { n.st.passDue = 0; await thrownTest(n, groups); }
    if (flag(t, 'warBeast')) await beastSlain(t, groups);
  } else {
    log(`${nm(t)} is wounded (${t.w} left).`, t.side);
    if (flag(t, 'survival')) await survivalInstinct(t, groups);
    if (flag(t, 'warBeast')) await stampedeTest(t, groups);
  }
}
/* Survival Instinct: every Wound that is not prevented calls for a Courage Test; a failure and it flees */
async function survivalInstinct(t, groups) {
  G.survN = (G.survN || 0) + 1;
  const ok = await courage(t, 'survival' + G.survN, groups);
  if (!ok) { log(`Survival Instinct: ${nm(t)} turns tail and flees the battle.`, t.side); goldDeath(t, null); kill(t, 'flees the battle (Survival Instinct)'); }
}
/* The Dragon's Hoard: a model slaying an enemy in Combat finds gold on a 6 */
const hoardGold = m => (G && G.sides && G.sides[m.side] && G.sides[m.side].key === 'DN' && m.gold) || 0;
function hoardRoll(src, groups) {
  const r = d6(); groups.push({ label: `The Dragon’s Hoard: ${nm(src)}`, side: src.side, dice: [r], ok: r === 6, res: r === 6 ? 'gold!' : 'no gold' });
  if (r !== 6) return;
  src.gold = (src.gold || 0) + 1; G.ver++;
  log(`The Dragon’s Hoard: ${nm(src)} claims gold from the fallen (${src.gold} gold).`, src.side);
}
/* Great Resilience (The Beornings): a Wound on a friendly Bear model is ignored on a natural 6 */
function greatResilience(t, groups) {
  if (!kwHas(t, 'Bear') || armyOf(t) !== 'BE') return false;
  const r = d6(); groups.push({ label: `Great Resilience ${nm(t)}`, side: t.side, dice: [r], ok: r === 6, res: r === 6 ? 'ignored' : 'wounded' });
  if (r === 6) log(`Great Resilience: ${nm(t)} shrugs off the Wound.`, t.side);
  return r === 6;
}
/* Thrown Rider rolls due from knockDown (Rules Manual p.70-71): run before anything else happens to the rider */
async function flushThrown(groups = []) {
  for (const m of G.models.filter(x => x.alive && x.st.thrownDue)) {
    m.st.thrownDue = 0; if (!m.mount) continue;
    // Sure-footed Steed (Brego): before he is parted from a living Brego, a 6 (Might may help) keeps the rider mounted and on his feet
    if (m.mount.alive && isCav(m) && flag(m, 'sureFooted')) {
      let r = d6(); if (r < 6) r = await askMight(m, r, 6, 'Sure-footed Steed');
      groups.push({ label: `Sure-footed Steed: ${nm(m)} (6)`, side: m.side, dice: [r], ok: r >= 6, res: r >= 6 ? 'stays mounted' : 'thrown' });
      if (r >= 6) { m.prone = 0; setProne(m); G.ver++; log(`Sure-footed Steed: ${nm(m)} stays mounted.`, m.side); continue; }
    }
    await thrown(m, groups);
  }
}
/* the one route for a Mount that loses its rider (Rules Manual p.70 Separated Mounts): Attacks 0 flees; otherwise a Courage Test on the Mount's own Courage. A pass would leave an unridden Mount model, which the engine does not have, so the rule's fallback applies and the Mount is removed. */
async function mountLoosesRider(t, groups, passes) {
  const mt = t.mount, mk = MOUNTS[mt.key] || {};
  if (!mk.a) { mt.alive = 0; log(`${nm(t)}'s ${mk.naam || 'Mount'} has Attacks 0 and flees as soon as it has no rider.`, t.side); return; }
  if (passes) { mt.alive = 0; return standAlone(t, mt, mk); }   // Radagast Dismounts from his Great Eagle: it passes automatically
  const r = [d6(), d6()], tot = r[0] + r[1], need = mk.c || 7, pass = tot >= need;
  groups.push({ label: `Mount Courage: ${nm(t)}`, side: t.side, dice: r, ok: pass, res: pass ? 'passed' : 'fled' });
  if (mk.unit) { mt.alive = 0; log(`${nm(t)}'s ${mk.naam} takes a Courage Test (${tot} vs ${need}): ${pass ? 'it stays and fights' : 'it flees'}.`, t.side); return pass ? standAlone(t, mt, mk) : null; }
  log(`${nm(t)}'s ${mk.naam} takes a Courage Test (${tot} vs ${need}): ${pass ? 'passed' : 'failed'}. No unridden Mount model is on the table, so it is removed.`, t.side);
  mt.alive = 0;
}
/* a Mount that stays and fights without its rider: a model of its own, with the Wounds it has left, where the Cavalry model stood (or as near as there is room) */
function standAlone(t, mt, mk) {
  const n = makeModel(t.side, mk.unit, t.wb, []); n.w = mt.w; n.x = t.x + 30; n.z = t.z; n.rot = t.rot;
  let at = null;
  for (let ring = 0; ring < 8 && !at; ring++) for (let k = 0; k < (ring ? 16 : 1); k++) {
    const d = ring * .6, a = t.rot + Math.PI + k / 16 * Math.PI * 2, x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d;
    if (Math.abs(x) > HALF - n.r || Math.abs(z) > HALF - n.r || terrainBlock(x, z, n.r, 1)) continue;
    if (G.models.some(o => o !== n && o.alive && o.on == null && Math.hypot(o.x - x, o.z - z) < o.r + n.r - .001 && !(o === t && ring === 0 && !t.alive))) continue;
    at = { x, z }; break;
  }
  if (!at) { G.models.pop(); log(`There is no room for the ${mk.naam}: it leaves the battle.`, t.side); return null; }
  n.x = at.x; n.z = at.z; n.st = { act: 2, moved: .001, separated: 1 };
  G.sides[t.side].start++; refigure(n); snap(n); G.ver++;
  log(`The ${mk.naam} stays and fights on without ${nm(t).split(',')[0]}.`, t.side);
  return n;
}
async function thrown(t, groups) {
  if (t.gob) return marauderThrown(t, groups);
  // Expert Rider (Rules Manual p.70 and the Cavalry rules): a Cavalry model with the rule may re-roll the dice on a Thrown Rider Test
  const expert = isCav(t) && flag(t, 'expertRider');
  const mount = t.mount, pas = t.pass ? passengerOff(t) : null;   // his Passenger is thrown too
  if (mount && mount.alive && MOUNTS[mount.key].unit) { t.mount = null; sizeModel(t); t.mount = mount; }   // the rider stands on his own base, so his Mount finds room beside him
  if (mount && mount.alive) await mountLoosesRider(t, groups);
  t.mount = null; sizeModel(t); refigure(t);
  await thrownTest(t, groups);
  if (pas) await thrownTest(pas, groups);
}
async function thrownTest(t, groups) {
  let r = d6();
  if (r < 6 && flag(t, 'expertRider')) { const r2 = d6(); groups.push({ label: `Expert Rider re-rolls the Thrown Rider Test: ${nm(t)}`, side: t.side, dice: [r, r2], ok: r2 === 6, res: 'the new roll stands' }); r = r2; }   // Expert Rider (Rules Manual p.125): re-roll any Thrown Rider Test
  if (r === 1) { groups.push({ label: `Thrown Rider ${nm(t)}`, side: t.side, dice: [r], ok: false, res: 'Knocked Flying' }); t.prone = 1; t.st.knocked = 1; setProne(t); await woundRoll({ str: 3, tgt: t, groups, label: 'Fall S3' }); }
  else if (r < 6) { groups.push({ label: `Thrown Rider ${nm(t)}`, side: t.side, dice: [r], ok: false, res: 'cannot act this turn' }); t.st.knocked = 1; }
  else groups.push({ label: `Thrown Rider ${nm(t)}`, side: t.side, dice: [r], ok: true, res: 'leaps into action' });
  G.ver++;
}
function visKill(m) { const g = objs[m.id]; if (g) tween(700, k => { g.rotation.z = 1.4 * ease(k); g.position.y = baseY(m) - k * .3; }, () => { g.visible = false; g.rotation.z = 0; }); }
function kill(m, how) {
  if (!m.alive) return;
  if (m.mad) sane(m);   // he falls as a casualty of his own army
  if (m.uid === 'boromir_wt') G.sides[m.side].mindFails = 1;   // Broken Mind: Boromir is slain, so Denethor fails his next test
  goldDeath(m, null);
  m.alive = 0; G.ver++;
  // The Price of Grief (Éomer): if Théoden or Éowyn is removed as a casualty, a friendly Éomer in the army re-rolls failed To Wound rolls in Strikes for the rest of the game
  if (m.uid === 'theoden' || m.uid === 'eowyn') G.models.forEach(o => { if (o.alive && o.side === m.side && o.uid === 'eomer') o.priceGrief = 1; });
  if (!/flees/.test(how || '')) m.slain = 1;
  if (sel === m.id) sel = null;
  log(`${nm(m)} ${how || 'is slain'}.`, m.side);
  if (m.pass) passengerOff(m).st.passDue = 1;   // the rider is slain: his Passenger is thrown (Thrown Rider Test in wound)
  if (m.drumOf != null) takeUpDrum(m);
  if (m.gear.banner && !isHero(m)) passBanner(m);
  if (flag(m, 'narsil') && ['LA', 'NUM'].includes(G.sides[m.side].key) && G.models.some(o => o.side === m.side && o.alive && flag(o, 'shards'))) {
    G.props = G.props || []; G.props.push({ id: 300 + G.props.length, kind: 'shards', owner: null, side: m.side, x: m.x, z: m.z, r: .35 });
    log('Narsil breaks beneath its fallen king. If Isildur reaches the shards he may take them up.', m.side);
  }
  visKill(m);
  G.powers = G.powers.filter(p => p.caster !== m.id);
  newCommander(m);
}
/* the Commander of a War Beast is slain: another model in the Howdah takes his place at once (Rules Manual, War Beasts) */
function newCommander(m) {
  if (m.on == null) return;
  const b = G.models[m.on]; if (!b || !b.alive || b.cmd !== m.id) return;
  const p = ridersOf(b).filter(o => o !== m).sort((a, c) => (isHero(c) ? 1 : 0) - (isHero(a) ? 1 : 0))[0];
  if (!p) return;
  b.cmd = p.id; p.seat = 0; syncAboard(b); snap(p);
  log(`${nm(p)} takes the Commander’s place on ${nm(b)}.`, b.side);
}
/* Rules Manual p.80: a Warrior banner bearer removed as a casualty may pass his banner to a friendly Warrior in base contact
   that is not Prone or Engaged and whose profile may take a banner. That model takes the wargear its banner option gives
   and drops the rest (a Warrior of Minas Tirith drops his spear and shield). */
function passBanner(m) {
  const opt = o => (UNITS[o.uid].opts || []).find(x => x.banner && !x.up);
  const to = alive(m.side).filter(o => o !== m && !isHero(o) && !o.gear.banner && !o.prone && !engaged(o) && touching(o, m) && opt(o) && o.drumOf == null && !o.crewRole)
    .sort((a, b) => edge(a, m) - edge(b, m))[0];
  if (!to) return;
  const ex = {}, kit = kitOf(to.uid, [opt(to)], ex);
  to.gear = kit.gear; if (kit.mount && !to.mount) to.mount = kit.mount;
  if (ex.noShield) to.noShield = 1; else delete to.noShield;
  m.gear.banner = 0; G.ver++;
  log(`${nm(to)} takes up the banner of the fallen ${nm(m)}.`, m.side);
  if (objs[to.id]) refigure(to);
}
function checkExhaust(m) { if (m.W <= 0) { const n = G.powers.length; G.powers = G.powers.filter(p => !(p.caster === m.id && p.dur === 'e')); if (G.powers.length < n) log(`The lasting powers of ${nm(m)} fade.`, m.side); } }

/* ================= Animation ================= */
const tweens = [];
const tween = (dur, fn, done) => tweens.push({ t0: performance.now(), dur: reduce || FAST ? 1 : dur, fn, done });
const ease = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
function animPath(m, pts) {
  const g = objs[m.id]; if (!g) return;
  const segs = []; let L = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); L += d; }
  g.rotation.y = m.rot;
  tween(Math.min(1300, 250 + L * 90), k => {
    let t = ease(k) * L, i = 0; while (i < segs.length - 1 && t > segs[i]) { t -= segs[i]; i++; }
    const f = segs[i] ? t / segs[i] : 1, x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
    g.position.set(x, heightAt(x, z) + (flag(m, 'fly') ? Math.sin(k * Math.PI) * 2.5 : Math.abs(Math.sin(k * Math.PI * Math.max(1, Math.round(L / 1.6)))) * .1), z);
  }, () => snap(m));
}
function snap(m) { if (m.cmd != null) syncAboard(m); const g = objs[m.id]; if (g) { g.position.set(m.x, baseY(m), m.z); g.rotation.y = m.rot; } }
function snapRot(m) { const g = objs[m.id]; if (g) g.rotation.y = m.rot; }

/* ================= Turn sequence ================= */
/* free Might and Will at the start of a turn: Mighty Hero, Staff of Power, the Lady and Lord of Lórien, the Shipwright's Power, Wise Counsel */
function freePoints() {
  for (const m of alive()) { if (flag(m, 'mightyHero')) m.freeM = 1; if (m.staff) m.freeW = 1; if (flag(m, 'freeWill')) m.freeW += 1; }
  // Wise Counsel: Elrond within 6" of Lindir at the start of the turn gains a free Will point
  for (const l of alive().filter(m => flag(m, 'wiseCounsel'))) for (const e of alive(l.side).filter(o => o.uid === 'elrond' && edge(o, l) <= 6)) { e.freeW += 1; log(`Wise Counsel: ${nm(e)} gains a free Will point this turn.`, e.side); }
}
/* The Serpent's Weapon (Raza): after deployment one enemy Hero is secretly chosen as his target; in a fight with it he has +2 Fight */
async function serpentTarget() {
  for (const r of alive().filter(m => flag(m, 'serpentWeapon'))) {
    const sd = G.sides[r.side]; if (sd.razaT != null) continue;
    const hs = alive(other(r.side)).filter(o => isHero(o) && !hiddenM(o)); if (!hs.length) continue;
    let t;
    if (isAI(r.side)) t = hs.find(o => o.general) || hs.sort((a, b) => TIERS[b.tier || 'minor'].rank - TIERS[a.tier || 'minor'].rank)[0];
    else { const q = await ask(`<h3>${esc(nm(r))}: The Serpent’s Weapon</h3><p>Secretly choose one enemy Hero as his target. In any fight with it he has +2 Fight.</p><div class="btnrow col">${hs.map(o => `<button data-v="${o.id}">${esc(nm(o))}</button>`).join('')}</div>`, r.side); t = G.models[+q.v] || hs[0]; }
    sd.razaT = t.id; log(`${nm(r)} has chosen his target (kept secret until they fight).`, r.side);
  }
}
/* "Is there a captain here ..." (Minas Tirith): while Denethor lives, Faramir passes every Courage Test and must Charge if he can */
const lordsWill = m => m.uid === 'faramir' && armyOf(m) === 'MT' && alive().some(o => o.uid === 'denethor' && armySide(o) === armySide(m));
/* Broken Mind (Denethor, Minas Tirith): after Priority is determined he takes an Intelligence Test. If he fails, the opponent controls him until
   the End Phase. He passes automatically while Boromir lives, and fails the first test after Boromir is slain. */
async function brokenMind() {
  for (const m of alive().filter(m => flag(m, 'brokenMind') && !m.mad)) {
    const sd = G.sides[m.side], groups = []; let ok;
    if (alive(m.side).some(o => o.uid === 'boromir_wt')) { ok = true; groups.push({ label: `Broken Mind ${nm(m)}: Boromir lives`, side: m.side, dice: [], ok: true, res: 'passed' }); }
    else if (sd.mindFails) { sd.mindFails = 0; ok = false; groups.push({ label: `Broken Mind ${nm(m)}: Boromir is slain`, side: m.side, dice: [], ok: false, res: 'failed' }); }
    else ok = intTest(m, groups);
    tray('Broken Mind', groups);
    if (ok) { log(`Broken Mind: ${nm(m)} keeps his wits this turn.`, m.side); continue; }
    madden(m);
    log(`Broken Mind: ${nm(m)} fails his Intelligence Test. ${SIDE[m.mad].naam} controls him this turn.`, m.side); flash(`Broken Mind: ${SIDE[m.mad].naam} controls ${nm(m)} this turn.`);
  }
}
/* m.mad: the side that controls him this turn. Nobody can use his Might, Will and Fate meanwhile, so they are put aside. He stays a model of his own
   Army (Broken Mind; Rules Manual, Friendly and Enemy), so the enemy may still attack him. */
function madden(m) {
  m.mad = other(m.side); m.kept = { M: m.M, W: m.W, F: m.F };
  m.M = m.W = m.F = 0; m.freeM = m.freeW = 0; if (m.freeF) m.freeF = 0;
  G.ver++; refresh();
}
function sane(m) {
  if (m.lent) giveBack(m);
  for (const k of ['M', 'W', 'F']) m[k] += m.kept[k];
  delete m.mad; delete m.kept; G.ver++;
}
/* the controlling player Activates him as if he is one of their models: only then does he change sides, and only if he Charges does that last */
const canTake = m => !!(G && m.mad && !m.lent && m.alive && G.phase === 'move' && G.active === m.mad && G.mv && G.mv.sub !== 'heroic' && !m.st.act && !engaged(m) && !m.st.knocked && !m.fx.transfix && !m.paralysed);
function lend(m) { m.lent = m.side; m.side = m.mad; G.ver++; refresh(); }
function giveBack(m) { m.side = m.lent; delete m.lent; G.ver++; }
/* back to his own side once his Activation is over without a Charge */
function letGoMad(all) { for (const m of G.models) if (m.lent && !m.st.charged && (all || (m.st.act === 2 && G.cur !== m.id))) giveBack(m); }
async function newTurn() {
  G.turn++; G.fights = []; G.passed = {}; G.standFast = []; G.fx = {}; G.dec = {}; undo = []; G.cur = null; G.hcMove = null; G.hurlT = [];
  for (const m of G.models) { m.st = {}; m.fx = {}; if (m.paralysed) m.fx.transfix = 1; if (m.stunT === G.turn) m.st.stunned = 1; m.freeM = 0; m.freeW = 0; }
  freePoints();
  if (G.turn === 1) await serpentTarget();
  G.powers = G.powers.filter(p => p.dur === 'e');
  for (const s of ['good', 'evil']) { const sd = G.sides[s]; if (!sd.broken && brokenNow(s)) { sd.broken = 1; log(`${sd.naam} is Broken: models must pass a Courage Test when they Activate.`, s); } }
  G.phase = 'priority'; refresh();
  let auto = null;
  const sar = alive('evil').find(m => flag(m, 'palantir'));
  if (sar && !G.sides.evil.palantir && G.turn > 1) {
    let use;
    if (isAI('evil')) use = window.AI ? AI.palantir() : false;
    else use = (await ask(`<h3>The Palantír</h3><p>Once per game Saruman may look into the Palantír and automatically win the roll for Priority.</p><div class="btnrow"><button class="seal" data-v="y">Use it</button><button data-v="n">Keep it</button></div>`, 'evil')).v === 'y';
    if (use) { G.sides.evil.palantir = 1; auto = 'evil'; log('Saruman gazes into the Palantír.', 'evil'); }
  }
  // "Do you think the eyes of the white tower are blind?" (Minas Tirith): once per game Denethor wins the roll for Priority; against the Palantír both are spent and the dice decide
  for (const m of alive().filter(m => m.uid === 'denethor' && armyOf(m) === 'MT' && !G.sides[m.side].eyes)) {
    const use = isAI(m.side) ? !!window.AI && AI.palantir() : (await ask(`<h3>The eyes of the White Tower</h3><p>Once per game Denethor may automatically win the roll for Priority.${auto ? ' Saruman has used the Palantír this turn: the dice then decide, and both are spent.' : ''}</p><div class="btnrow"><button class="seal" data-v="y">Use it</button><button data-v="n">Keep it</button></div>`, m.side)).v === 'y';
    if (use) { G.sides[m.side].eyes = 1; auto = auto ? null : m.side; log('“Do you think the eyes of the White Tower are blind?” Denethor looks into the Palantír.', m.side); }
  }
  if (G.turn === 1) for (const s of ['good', 'evil']) { const el = alive(s).find(m => flag(m, 'foresight')); if (el) { G.sides[s].foresight = d6(); log(`Foresight of the Eldar: ${nm(el)} has ${G.sides[s].foresight} Foresight point${G.sides[s].foresight > 1 ? 's' : ''} to spend on Priority rolls.`, s); } }
  let winner;
  for (;;) {
    let g = d6(), e = d6();
    const mb = mirrorPrio(); if (mb === 'good') g++; else if (mb === 'evil') e++;
    if (mb && !auto) log(`The Mirror of Galadriel: ${SIDE[mb].naam} adds 1 to the Priority roll.`, mb);
    if (!auto) { const add = await foresight(g, e); if (add.good) g += add.good; if (add.evil) e += add.evil; }
    if (auto) { winner = auto; tray(`Turn ${G.turn} · priority`, [{ label: 'Palantír', side: auto, dice: [], ok: true, res: `${SIDE[auto].naam} chooses` }]); break; }
    if (g !== e) { winner = g > e ? 'good' : 'evil'; tray(`Turn ${G.turn} · priority`, [{ label: mb === 'good' ? 'Good (+1 Mirror)' : 'Good', side: 'good', dice: [g] }, { label: mb === 'evil' ? 'Evil (+1 Mirror)' : 'Evil', side: 'evil', dice: [e] }, { label: 'Chooses priority', side: 'n', dice: [], ok: true, res: SIDE[winner].naam }]); break; }
    if (G.turn > 1) { winner = other(G.chooser); tray(`Turn ${G.turn} · priority`, [{ label: 'Good', side: 'good', dice: [g] }, { label: 'Evil', side: 'evil', dice: [e] }, { label: 'Tie: the other player chooses', side: 'n', dice: [], ok: true, res: SIDE[winner].naam }]); break; }
  }
  G.chooser = winner; G.prioWho = winner;
  if (isAI(winner)) { G.priority = window.AI ? AI.choosePriority(winner) : winner; }
  else {
    const r = await ask(`<h3>Priority – turn ${G.turn}</h3><p><b>${SIDE[winner].naam}</b> chooses who has Priority this turn.</p>
      <div class="btnrow"><button class="seal" data-v="${winner}">${SIDE[winner].naam} takes Priority</button><button data-v="${other(winner)}">Give it to ${SIDE[other(winner)].naam}</button></div>`, winner);
    G.priority = r.v;
  }
  if (G.priority !== winner && alive(winner).some(m => m.uid === 'faramir')) G.pupil = { side: winner, turn: G.turn };   // Wizard's Pupil (Faramir)
  log(`Turn ${G.turn}: ${SIDE[G.priority].naam} has Priority.`, G.priority);
  await brokenMind();
  await hornOfGorgoroth();
  await raiseTheBanners();
  await fromTheDeep();
  drumStart();
  await startMovePhase();
}
/* Foresight of the Eldar: Elrond's player may spend Foresight points, each adding 1 to the Priority roll */
async function foresight(g, e) {
  const out = {};
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s], el = alive(s).find(m => flag(m, 'foresight'));
    if (!el || !sd.foresight) continue;
    const mine = s === 'good' ? g : e, theirs = s === 'good' ? e : g, tieWins = G.turn > 1 && G.chooser && other(G.chooser) === s;
    const need = theirs - mine + (tieWins ? 0 : 1);
    if (need < 1 || need > sd.foresight || mine + need > 6) continue;
    let use;
    if (isAI(s)) use = need <= 2;
    else use = (await ask(`<h3>Foresight of the Eldar</h3><p>${SIDE[s].naam} rolled <b>${mine}</b> for Priority against <b>${theirs}</b>. Spend ${need} of ${esc(nm(el).split(',')[0])}’s ${sd.foresight} Foresight point${sd.foresight > 1 ? 's' : ''} to win the roll?</p>
      <div class="btnrow"><button class="seal" data-v="y">Spend ${need}</button><button data-v="n">Keep them</button></div>`, s)).v === 'y';
    if (!use) continue;
    sd.foresight -= need; out[s] = need;
    log(`Foresight of the Eldar: ${SIDE[s].naam} spends ${need} point${need > 1 ? 's' : ''} and adds ${need} to the Priority roll (${sd.foresight} left).`, s);
  }
  return out;
}
function brokenNow(s) {
  if (isDM(s)) { const b = balrogOf(s); if (b) { if (!b.alive) return true; if (b.w >= 6) return false; } }
  if (frodoArmy(s) && frodoAlive(s)) return false;   // You have my sword: never Broken while Frodo lives
  // "You do not know pain, you do not know fear": Lurtz's Scouts break at 66% instead of 50%
  return casualties(s) > G.sides[s].start * (G.sides[s].key === 'LS' ? .66 : .5);
}
/* why an army that lost more than half its models is still not Broken (shown on the end screen) */
const hobbitNear = m => !!(G && G.models && G.models.some(o => o !== m && o.alive && o.side === m.side && frodoArmy(o.side) && U(o).kw.includes('Hobbit') && edge(o, m) <= 3));
const frodoArmy = s => ['FP', 'BF'].includes(G.sides[s].key);   // the armies with "You have my sword"
const frodoAlive = s => !!(G && G.models && G.models.some(o => o.alive && o.uid === 'frodo' && o.side === s));
function unbrokenWhy(s) {
  if (frodoArmy(s) && !G.sides[s].broken && frodoAlive(s) && casualties(s) > G.sides[s].start * .5) return 'The Fellowship is not Broken while Frodo lives: "You have my sword".';
  if (G.sides[s].broken || brokenNow(s) || !isDM(s)) return '';
  const b = balrogOf(s); if (!b || !b.alive || b.w < 6) return '';
  if (casualties(s) <= G.sides[s].start * .5) return '';
  return `${G.sides[s].naam} is not Broken although more than half its models are lost: Dominion of the Balrog, the Balrog still has ${b.w} Wounds (6 or more).`;
}
function casualties(s) { return G.models.filter(m => m.side === s && !m.alive && !m.reserve && !m.engine).length + (G.sides[s].passLost || 0); }

/* ---------- heroic actions ---------- */
const HEROIC = { move: ['Heroic Move', 'Heroic March', 'Heroic Resolve', 'Heroic Channelling'], shoot: ['Heroic Shoot', 'Heroic Accuracy'], fight: ['Heroic Combat', 'Heroic Strike', 'Heroic Strength', 'Heroic Defence', 'Heroic Challenge'] };
const UNIVERSAL = ['Heroic Move', 'Heroic Shoot', 'Heroic Combat'];
const HEROIC_TXT = {
  'Heroic Move': 'Acts first in the Move phase; friends within 6″ may move with him (With Me!).',
  'Heroic March': 'He and friends within 6″ move 3″ further (5″ when mounted or flying); he may not charge.',
  'Heroic Resolve': 'Friends within 6″ get a free Resist dice; he passes Courage tests for a Broken army.',
  'Heroic Channelling': 'His next power is cast as if he rolled a 6.',
  'Heroic Shoot': 'Shoots before everyone else. He may shout Loose!: friends within 6″ then shoot with him, or not at all this phase.',
  'Heroic Accuracy': 'He gains Sharpshooter and re-rolls failed In The Way tests.',
  'Heroic Combat': 'His fight is resolved first; if every enemy falls, he may move or charge again.',
  'Heroic Strike': 'Adds D3 to his Fight value for this phase.',
  'Heroic Strength': 'Doubles his Strength for his Strikes this turn (max 10).',
  'Heroic Defence': 'He is only wounded on a natural 6 this Fight phase.',
  'Heroic Challenge': 'Names an enemy Hero of the same or a higher tier within 6″: +1 Attack and +1 To Wound against him while they fight, and 1 Might back for slaying him. If he accepts, he gets the same, and both must charge each other until one falls.'
};
const freeCombat = m => !!(flag(m, 'demon') || flag(m, 'narsil') || (m.uid === 'lurtz' && armyOf(m) === 'LS') || (m.uid === 'eomer' && armyOf(m) === 'RE'));   // Riders of Éomer: "To the King!"
/* Monstrous Rampage (Harad army bonus): a Hero atop a Mûmak may once per game declare a Heroic Combat for free */
const rampageFree = (m, h) => h === 'Heroic Combat' && armyOf(m) === 'HAR' && !m.rampageUsed && m.on != null && !!G.models[m.on] && G.models[m.on].cmd === m.id && (G.models[m.on].uid === 'mumak' || G.models[m.on].uid === 'royal_mumak');
/* A Chance for Faramir … to show his Quality (Minas Tirith): once his army is Broken, a Heroic Resolve is free for him each turn */
const qualityFree = (m, h) => h === 'Heroic Resolve' && m.uid === 'faramir' && !!G.sides[m.side].broken;
function heroicCost(m, h) { if (qualityFree(m, h)) return 0; if (h === 'Heroic March' && raisedBanner(m.side, 'gundabad') && kwHas(m, 'Gundabad')) return 0;   // Raise the Banners: the Banner of Gundabad
  if (m.st.death && (h === 'Heroic Combat' || h === 'Heroic Strike')) return 0;   // “Death!” (Riders of Théoden)
  if (h === 'Heroic Move' && m.fury != null && m.fury === G.turn - 1) return 0;   // Beorn's Fury (Radagast's Alliance)
  if (h === 'Heroic Combat' && (freeCombat(m) || rampageFree(m, h))) return 0; return alive(other(m.side)).some(o => flag(o, 'wormtongue') && edge(o, m) <= 6) ? 2 : 1; }
function canDeclare(m, h, phase) {
  if (!m.alive || !isHero(m) || m.fx.transfix || m.st.knocked || corrupted(m)) return false;
  if (!(UNIVERSAL.includes(h) || U(m).heroics.includes(h))) return false;
  if (might(m) < heroicCost(m, h) && !rightHandOK(m, h)) return false;
  if (phase === 'move' && ['Heroic Move', 'Heroic March'].includes(h) && engaged(m)) return false;
  if (h === 'Heroic Shoot') return phase === 'shoot' && !engaged(m) && (!shootBar(m) || (!m.ringOn && looseList(m).length > 0));   // only offered when it lets somebody shoot
  if (phase === 'shoot' && engaged(m)) return false;   // Heroic Accuracy: never while Engaged (Rules Manual, Heroic Accuracy section); Deadly Shot only lets him shoot
  if (h === 'Heroic Challenge') return phase === 'fight' && challengeTargets(m).length > 0;
  if (phase === 'fight' && rampageFree(m, h)) { const b = G.models[m.on]; return b.alive && !b.stampede && engaged(b); }   // Monstrous Rampage: he fights through his Mûmak
  if (phase === 'fight' && !engaged(m) && !G.fights.some(f => f.sup.good.includes(m.id) || f.sup.evil.includes(m.id))) return false;
  if (h === 'Heroic Channelling' && !U(m).powers) return false;
  return true;
}
const prioLine = () => G.priority ? `<p class="prioline"><b class="${G.priority}">${SIDE[G.priority].naam}</b> has Priority this turn${G.prioWho && G.prioWho !== G.priority ? ` (${SIDE[G.prioWho].naam} won the roll and gave it away)` : G.prioWho ? ` (won the roll)` : ''}${G.phase === 'move' ? ' and moves first' : G.phase === 'shoot' ? ' and shoots first' : ' and chooses the order of the fights'}.</p>` : '';
/* Whips of the Master: a friendly Hero within 6" of a Taskmaster (the Taskmaster himself too) makes a Heroic Move, March or Shoot free on a 4+.
   Returns true when the Might point is not spent, false after a failed roll, null when the rule does not apply. */
function whipsFree(m, h, groups) {
  if (!['Heroic Move', 'Heroic March', 'Heroic Shoot'].includes(h) || heroicCost(m, h) < 1 || !alive(m.side).some(o => flag(o, 'whips') && edge(o, m) <= 6)) return null;
  const r = d6(), ok = r >= 4;
  groups.push({ label: `Whips of the Master: ${nm(m)} (4+)`, side: m.side, dice: [r], ok, res: ok ? 'free' : 'Might spent' });
  return ok;
}
/* Heroic choice: tap a Hero's name to see where he stands. He gets a gold ring and the camera
   comes close. On a narrow screen (phone) the dialog steps aside until Back; on a wide screen it stays
   beside the table. */
let peekSave = null, peekRing = null;
const narrowScreen = () => innerWidth <= 760;
function clearPeekRing() { if (peekRing) { scene.remove(peekRing); peekRing = null; } }
function peekHero(id) {
  const m = G.models[id]; if (!m) return;
  clearPeekRing();
  peekRing = new THREE.Group();
  for (const d of [0, .12, .24]) peekRing.add(loop3(m.x, m.z, m.r + .7 + d, 0xf6c443, .95));
  scene.add(peekRing);
  if (narrowScreen() && !peekSave) peekSave = { p: camera.position.clone(), t: controls.target.clone() };
  hov = null; updateRings();
  const tgt = new V(m.x, heightAt(m.x, m.z) + .5, m.z);
  const dir = camera.position.clone().sub(controls.target); if (dir.length() < .1) dir.set(0, 1, 1);
  const pos = tgt.clone().addScaledVector(dir.normalize(), 16);
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  tween(500, k => { const q = ease(k); camera.position.lerpVectors(p0, pos, q); controls.target.lerpVectors(t0, tgt, q); });
  if (!narrowScreen()) return;
  $('modal').hidden = true;
  let bar = $('peekbar');
  if (!bar) { bar = document.createElement('div'); bar.id = 'peekbar'; document.body.appendChild(bar); bar.addEventListener('click', e => { if (e.target.closest('[data-back]')) peekBack(); }); }
  bar.innerHTML = `<span>${esc(nm(m).split(',')[0])}</span><button type="button" class="seal" data-back>Back to choice</button>`;
  bar.hidden = false;
}
function peekBack() {
  clearPeekRing();
  if (!peekSave) { $('peekbar') && ($('peekbar').hidden = true); return; }
  const s = peekSave; peekSave = null; updateRings();
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  tween(400, k => { const q = ease(k); camera.position.lerpVectors(p0, s.p, q); controls.target.lerpVectors(t0, s.t, q); });
  $('peekbar').hidden = true; $('modal').hidden = false;
}
$('box').addEventListener('click', e => { const b = e.target.closest('[data-peek]'); if (b) peekHero(+b.dataset.peek); });
async function declareHeroics(phase) {
  const cols = {}, dec = {};
  for (const s of ['good', 'evil']) cols[s] = alive(s).filter(m => HEROIC[phase].some(h => canDeclare(m, h, phase)));
  const frodoOK = phase === 'fight' && G.sides.good.key === 'MOTW' && !G.sides.good.forFrodo && alive('good').some(m => m.uid === 'aragorn');
  let frodo = false;
  // the NPC declares first, so the player can respond
  const aiNotes = [];
  for (const s of ['good', 'evil']) if (isAI(s) && window.AI) {
    const d = AI.heroics(phase, s, cols[s].map(m => ({ m, opts: HEROIC[phase].filter(h => canDeclare(m, h, phase)) })));
    for (const [id, h] of Object.entries(d)) { dec[id] = h; aiNotes.push(`${nm(G.models[id])}: ${h}`); }
    if (s === 'good' && frodoOK && AI.forFrodo()) frodo = true;
  }
  const humanCols = ['good', 'evil'].filter(s => !isAI(s) && (cols[s].length || (s === 'good' && frodoOK)));
  let docked = null;
  if (humanCols.length) {
    docked = $('modal').classList.contains('dock'); $('modal').classList.add('dock');   // the choice sits beside the table, as the fight panels do
    const colHTML = (s, one) => `<div>${one ? '' : `<h4 style="color:${SIDE[s].kleur}">${SIDE[s].naam}</h4>`}${cols[s].length ? cols[s].map(m => `<div class="hrow"><p class="hn"><button type="button" class="who heroName" data-peek="${m.id}" title="Show where he stands on the table">${esc(nm(m).split(',')[0])} <span aria-hidden="true">◎</span></button> <small title="${esc(mightTxt(m))}">${might(m)} Might${heroicCost(m) > 1 ? ' · costs 2 (Wormtongue)' : ''}${freeCombat(m) ? ' · Combat is free' : ''}</small></p>
        <div class="pills" role="radiogroup" aria-label="Heroic Action for ${esc(nm(m))}"><label><input type="radio" name="h${m.id}" value="" checked><span>No</span></label>${HEROIC[phase].filter(h => canDeclare(m, h, phase)).map(h => `<label title="${esc(HEROIC_TXT[h] || '')}"><input type="radio" name="h${m.id}" value="${h}"><span>${h.replace('Heroic ', '')}</span></label>`).join('')}</div><p class="hdesc"></p></div>`).join('') : '<p class="muted">No Heroes able to act now.</p>'}
        ${s === 'good' && frodoOK ? `<label class="ch frodo"><input type="checkbox" name="forFrodo"> “For Frodo!” – Aragorn rallies his men (once per game)</label>` : ''}</div>`;
    const phaseTxt = `${phase[0].toUpperCase() + phase.slice(1)} phase · 1 Might each`;
    const firstTxt = G.priority ? `<b class="${G.priority}">${SIDE[G.priority].naam}</b> ${phase === 'move' ? 'moves' : phase === 'shoot' ? 'shoots' : 'picks the fights'} first` : '';
    if (NET) {
      // online: the player without Priority declares first, then the other answers
      const order = humanCols.slice().sort((a, b) => (a === G.priority) - (b === G.priority)), said = [];
      for (const s of order) {
        const r = await ask(`<h3>Heroic actions?</h3>
          <p class="sub">${SIDE[s].naam} · ${phaseTxt}${firstTxt ? ' · ' + firstTxt : ''}</p>${said.length ? `<p class="npcsay">${esc(SIDE[other(s)].naam)} declares: ${said.map(esc).join(' · ')}</p>` : ''}
          <div class="her one">${colHTML(s, true)}</div><div class="btnrow"><button class="seal" data-v="ok">Confirm</button></div>`, s);
        for (const m of cols[s]) { const h = r.vals['h' + m.id]; if (h) { dec[m.id] = h; said.push(`${nm(m)}: ${h}`); } }
        if (r.vals.forFrodo) { frodo = true; said.push('For Frodo!'); }
        if (!said.length) said.push('nothing');
      }
    } else {
    const r = await ask(`<h3>Heroic actions?</h3><p class="sub">${phaseTxt}${firstTxt ? ' · ' + firstTxt : ''}</p>
      ${aiNotes.length ? `<p class="npcsay">The NPC declares: ${aiNotes.map(esc).join(' · ')}</p>` : isAI(other(humanCols[0])) ? '<p class="npcsay">The NPC declares nothing.</p>' : ''}
      <div class="her ${humanCols.length === 1 ? 'one' : ''}">${humanCols.map(s => colHTML(s, humanCols.length === 1)).join('')}</div><div class="btnrow"><button class="seal" data-v="ok">Confirm</button></div>`);
    for (const s of humanCols) for (const m of cols[s]) { const h = r.vals['h' + m.id]; if (h) dec[m.id] = h; }
    if (r.vals.forFrodo) frodo = true;
    }
  }
  if (docked === false) $('modal').classList.remove('dock');
  clearPeekRing();
  const whips = [], mob = [], free = await masterOfBattle(dec, phase, mob);
  if (mob.length) tray('Master of Battle', mob);
  for (const [id, h] of Object.entries(dec)) {
    const m = G.models[id];
    if (free.has(+id)) continue;
    if (whipsFree(m, h, whips)) { log(`${nm(m)} declares ${h}; the Taskmaster's whip makes it free.`, m.side); continue; }
    if (rampageFree(m, h)) { m.rampageUsed = 1; m.st.rampage = 1; log(`${nm(m)} declares ${h} from atop the Mûmak: Monstrous Rampage makes it free (once per game).`, m.side); continue; }
    if (await rightHand(m, h)) continue;
    spendMight(m, heroicCost(m, h)); log(`${nm(m)} declares ${h}.`, m.side);
  }
  if (whips.length) tray('Whips of the Master', whips);
  await sapFortitude(dec);
  imposingPresence(dec);
  lordOfBlades(dec, phase);
  if (frodo) {
    G.sides.good.forFrodo = 1; const ar = alive('good').find(m => m.uid === 'aragorn');
    for (const m of alive('good')) if (!flag(m, 'eagle') && edge(ar, m) <= 6) m.fx.forFrodo = 1;
    ar.fx.forFrodo = 1; log('“For Frodo!” – the men around Aragorn fight with new heart.', 'good');
  }
  return dec;
}

/* ---------- move phase ---------- */
/* The Army of Gundabad, once Priority is determined and while its General is alive on the battlefield */
const gundabadGeneral = s => { const g = G.sides[s].key === 'GUN' && G.models[G.sides[s].general]; return g && g.alive && !g.reserve ? g : null; };
async function hornOfGorgoroth() {
  for (const s of ['good', 'evil']) {
    if (G.sides[s].hornG || !gundabadGeneral(s)) continue;
    let use;
    // the NPC keeps it for the turn in which Courage decides most: an army is Broken; or the battle is well under way
    if (isAI(s)) use = !!(G.sides.good.broken || G.sides.evil.broken) || G.turn >= 6;
    else use = (await ask(`<h3>The Horn of Gorgoroth</h3><p>Once per game: until the end of the turn, friendly Gundabad models gain +2 on Courage Tests and all enemy models suffer -2.</p><div class="btnrow"><button class="seal" data-v="y">Blow the Horn</button><button data-v="n">Not yet</button></div>`, s)).v === 'y';
    if (!use) continue;
    G.sides[s].hornG = G.turn; log('The Horn of Gorgoroth sounds: +2 Courage for Gundabad and -2 for the enemy until the end of the turn.', s); G.ver++;
  }
}
const TOWER = { dolguldur: ['The Banner of Dol Guldur', 'all friendly Gundabad models count as in range of a banner'],
  gundabad: ['The Banner of Gundabad', 'friendly Gundabad Heroes may declare a Heroic March for free'],
  angmar: ['The Banner of Angmar', 'Gundabad models ignore a Wound on a natural 6; Berserkers pass Oblivious to Pain on a natural 5+'] };
async function raiseTheBanners() {
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s]; if (!gundabadGeneral(s)) continue;
    const last = sd.raised && sd.raised.turn === G.turn - 1 ? sd.raised.k : null, may = Object.keys(TOWER).filter(k => k !== last);
    let k;
    if (isAI(s)) {
      // far apart: march; otherwise the two fighting banners in turn
      const near = alive(s).some(m => alive(other(s)).some(e => edge(m, e) <= 14));
      k = (near ? ['dolguldur', 'angmar'] : ['gundabad', 'angmar']).find(x => may.includes(x));
    } else k = (await ask(`<h3>Raise the Banners</h3><p>Choose a banner on the signal tower. It lasts until the End Phase${last ? `; ${TOWER[last][0]} flew last turn and may not be raised again` : ''}.</p><div class="btnrow col">${may.map(x => `<button data-v="${x}"><b>${TOWER[x][0]}</b>: ${TOWER[x][1]}</button>`).join('')}<button data-v="n">None</button></div>`, s)).v;
    if (!TOWER[k]) continue;
    sd.raised = { k, turn: G.turn }; log(`Raise the Banners: ${TOWER[k][0]} (${TOWER[k][1]}).`, s); G.ver++;
  }
}
async function drumsInTheDeep() {
  for (const s of ['good', 'evil']) {
    if (!isDM(s) || G.sides[s].drumsDeep || !alive(s).length) continue;
    let use;
    if (isAI(s)) use = window.AI && AI.drumsDeep ? AI.drumsDeep(s) : false;
    else use = (await ask(`<h3>Drums in the Deep</h3><p>Once per game, at the start of a Move Phase: until the End Phase, enemy models suffer -1 on Courage Tests, friendly Moria Goblins gain +1 and count as being in range of a banner.</p><div class="btnrow"><button class="seal" data-v="y">Beat the drums</button><button data-v="n">Not yet</button></div>`, s)).v === 'y';
    if (!use) continue;
    G.sides[s].drumsDeep = G.turn;
    log('Drums in the Deep: the drums of Moria thunder until the End Phase.', s);
    G.ver++;
  }
}
/* Invoke the Bruinen (Rivendell army bonus): once per game, at the start of a Move Phase in which the army is Broken, while
   Elrond or Arwen is on the battlefield. A 25mm marker goes within 12" and Line of Sight of one of them; every enemy within 3"
   of it rolls a D6: equal to or over its Strength, or a natural 6, and it suffers a Strength 4 hit and is knocked Prone. */
const BRUINEN_R = .5;
const bruinenStr = o => isCav(o) ? U(o).stats[3] + (o.fx.enrage ? 2 : 0) : S(o).s;
const bruinenOdds = o => Math.max(1, 7 - Math.max(1, bruinenStr(o))) / 6;
function bruinenSpots(side) {
  const callers = alive(side).filter(m => m.uid === 'elrond' || m.uid === 'arwen'), foes = alive(other(side)).filter(o => !o.ringOn);
  const out = [];
  for (let x = -HALF + 1; x <= HALF - 1; x += 1) for (let z = -HALF + 1; z <= HALF - 1; z += 1) {
    const pt = { x, z, r: BRUINEN_R, height: .3, prone: 0 };
    const hit = foes.filter(o => edge(o, pt) <= 3);
    if (!hit.length || G.models.some(o => o.alive && cdist(o, pt) < o.r + BRUINEN_R)) continue;
    const by = callers.find(c => edge(c, pt) <= 12 && los(c, pt).vis > 0);
    if (!by) continue;
    out.push({ x, z, by: by.id, hit: hit.map(o => o.id), score: hit.reduce((a, o) => a + bruinenOdds(o) * (isHero(o) ? 2 : 1), 0) });
  }
  return out.sort((a, b) => b.score - a.score);
}
/* ---------- Minas Morgul and The Black Gate ---------- */
/* Temptation of Sauron and A Fell Light is in Them: the enemy player moves (and may charge with) this model.
   A charge follows the usual rules: a Terror target needs a Courage Test first. */
async function forcedCharge(t, e, spot, groups, why) {
  if (terrorOf(e, t)) { const ok = await courage(t, 'terror', groups, { vs: e }); if (!ok) { log(`${nm(t)} freezes in terror before ${nm(e)} and stays where it is.`, t.side); return false; } }
  t.x = spot.x; t.z = spot.z; t.st.moved = spot.cost || .001; t.st.charged = 1; t.st.chargeTerrain = inDifficult(t.x, t.z);
  t.rot = Math.atan2(e.x - t.x, e.z - t.z); e.rot = Math.atan2(t.x - e.x, t.z - e.z); snapRot(e); G.ver++;
  animPath(t, spot.pts || [[t.x, t.z]]);
  log(`${why}: ${nm(t)} is made to charge ${nm(e)}.`, e.side);
  return true;
}
const temptTargets = s => alive(other(s)).filter(t => !t.undeployed && !engaged(t) && !t.paralysed && !warded(t, s));
async function temptationOfSauron() {
  for (const s of ['good', 'evil']) {
    if (G.sides[s].key !== 'BG' || !alive(s).length) continue;
    const pool = temptTargets(s); if (!pool.length) continue;
    let t = null;
    if (isAI(s)) t = window.AI && AI.temptTarget ? AI.temptTarget(s, pool) : null;
    else {
      const top = pool.slice().sort((a, b) => (isHero(b) - isHero(a)) || (S(b).i - S(a).i) || (cdist(a, nearestFoe(a)) - cdist(b, nearestFoe(b)))).slice(0, 8);
      const r = await ask(`<h3>Temptation of Sauron</h3><p>Choose one enemy model: it takes an Intelligence Test and, if it fails, you move it up to its full Move (and may make it charge). It cannot move again this Move Phase.</p><div class="btnrow col">${top.map(o => `<button data-v="${o.id}">${esc(nm(o))} · Intelligence ${S(o).i}+</button>`).join('')}<button class="seal" data-v="n">No one</button></div>`, s);
      t = r.v === 'n' ? null : G.models[+r.v] || null;
    }
    if (!t || !t.alive) continue;
    const groups = [];
    log(`Temptation of Sauron: the Eye turns on ${nm(t)}.`, s);
    const ok = intTest(t, groups); tray('Temptation of Sauron', groups);
    if (ok) { log(`${nm(t)} resists the Temptation of Sauron.`, t.side); continue; }
    t.st.compelled = 1;   // it cannot move later this Move Phase, whatever the outcome
    await temptMove(s, t);
    refresh();
  }
}
function nearestFoe(m) { return alive(other(m.side)).sort((a, b) => cdist(a, m) - cdist(b, m))[0] || m; }
async function temptMove(s, t) {
  const groups = [], mv = S(t).mv;
  const charges = alive(s).filter(e => !e.undeployed && canSee(t, e)).map(e => ({ e, sp: chargeSpot(t, e) })).filter(o => o.sp && o.sp.cost <= mv + 1e-6);
  if (isAI(s)) {
    const d = window.AI && AI.temptMove ? AI.temptMove(t, charges) : null;
    if (!d) log(`Temptation of Sauron: ${nm(t)} falters, but is left where it stands.`, s);
    if (d && d.charge) { const o = charges.find(c => c.e === d.charge); if (o) await forcedCharge(t, o.e, o.sp, groups, 'Temptation of Sauron'); }
    else if (d && d.x != null) { const p = findPath(t, d.x, d.z, 'move'); if (!p.err && p.cost <= mv + 1e-6) { t.x = d.x; t.z = d.z; t.st.moved = p.cost || .001; G.ver++; animPath(t, p.pts); log(`Temptation of Sauron: ${nm(t)} is led ${fmt(p.cost)} astray.`, s); } }
    if (groups.length) tray('Temptation of Sauron', groups);
    return;
  }
  const r = await ask(`<h3>Temptation of Sauron</h3><p>${esc(nm(t))} fails. Move it up to ${fmt(mv)}, or make it charge one of your models.</p><div class="btnrow col">${charges.map(o => `<button data-v="c${o.e.id}">Charge ${esc(nm(o.e))} (${fmt(o.sp.cost)})</button>`).join('')}<button class="seal" data-v="m">Move it: click a spot</button><button data-v="n">Leave it where it is</button></div>`, s);
  if (r.v[0] === 'c') { const o = charges.find(c => c.e.id === +r.v.slice(1)); if (o) await forcedCharge(t, o.e, o.sp, groups, 'Temptation of Sauron'); if (groups.length) tray('Temptation of Sauron', groups); return; }
  if (r.v !== 'm') return;
  await new Promise(done => { G.compel = { caster: alive(s)[0].id, target: t.id, full: 2, done }; G.ver++; refresh(); flash(`Click where ${nm(t)} must go (max ${fmt(mv)}; not into your Control Zones). Esc leaves it.`); });
}
/* A Fell Light is in Them: at the end of a Spectre's move, an enemy within 12" in sight takes an Intelligence Test;
   a failure and it walks straight at the Spectre (and may be made to charge it) */
async function fellLight(m) {
  if (!m.alive || !flag(m, 'fellLight')) return;
  const pool = alive(other(m.side)).filter(t => !t.undeployed && !engaged(t) && !t.paralysed && edge(m, t) <= 12 && canSee(m, t));
  if (!pool.length) return;
  let t = null;
  if (isAI(m.side)) t = window.AI && AI.fellLight ? AI.fellLight(m, pool) : null;
  else {
    const top = pool.slice().sort((a, b) => edge(m, a) - edge(m, b)).slice(0, 8);
    const r = await ask(`<h3>A Fell Light is in Them</h3><p>${esc(nm(m))} may lure one enemy within 12″: it takes an Intelligence Test and, if it fails, walks straight towards the Spectre.</p><div class="btnrow col">${top.map(o => `<button data-v="${o.id}">${esc(nm(o))} · ${fmt(edge(m, o))} · Intelligence ${S(o).i}+</button>`).join('')}<button class="seal" data-v="n">No one</button></div>`, m.side);
    t = r.v === 'n' ? null : G.models[+r.v] || null;
  }
  if (!t || !t.alive) return;
  const groups = [];
  const ok = intTest(t, groups);
  if (ok) { tray('A Fell Light is in Them', groups); log(`${nm(t)} resists the fell light of ${nm(m)}.`, t.side); return; }
  t.st.compelled = 1; t.st.noMove = 1; t.st.act = 2; t.st.fellLight = 1;   // no further move, no Active abilities this turn
  // straight towards the Spectre, stopping at another enemy's Control Zone, an obstacle or another model
  const L = cdist(t, m) || 1, dx = (m.x - t.x) / L, dz = (m.z - t.z) / L, mv = S(t).mv, step = .1;
  let used = 0, x = t.x, z = t.z, reach = false;
  for (let k = 1; k <= 400; k++) {
    const nx = t.x + dx * step * k, nz = t.z + dz * step * k;
    const c = step * costMul(t, nx, nz); if (used + c > mv + 1e-6) break;
    if (Math.hypot(nx - m.x, nz - m.z) - m.r - t.r <= .005) { reach = true; break; }
    if (blockedAt(nx, nz, t, 1, m) || inWood(nx, nz) && flag(t, 'fly')) break;
    if (alive(m.side).some(o => o !== m && hasCZ(o) && Math.hypot(nx - o.x, nz - o.z) - o.r - t.r < 1)) break;
    if (alive().some(o => o !== t && o !== m && Math.hypot(nx - o.x, nz - o.z) - o.r - t.r < .01)) break;
    x = nx; z = nz; used += c;
  }
  let charge = false;
  if (reach) {
    if (isAI(m.side)) charge = !isCav(t) && !isMonster(t);
    else charge = (await ask(`<h3>A Fell Light is in Them</h3><p>${esc(nm(t))} reaches ${esc(nm(m))}. Make it charge the Spectre?</p><div class="btnrow"><button class="seal" data-v="y">Charge</button><button data-v="n">Stop just short</button></div>`, m.side)).v === 'y';
  }
  if (charge) {
    const sp = { x: m.x - dx * (m.r + t.r + .005), z: m.z - dz * (m.r + t.r + .005) };
    sp.cost = used + step; sp.pts = [[t.x, t.z], [sp.x, sp.z]];
    if (!blockedAt(sp.x, sp.z, t, 0, m) && await forcedCharge(t, m, sp, groups, 'A Fell Light is in Them')) { tray('A Fell Light is in Them', groups); return; }
  }
  if (used > 0) { const pts = [[t.x, t.z], [x, z]]; t.x = x; t.z = z; t.st.moved = used; G.ver++; animPath(t, pts); log(`A Fell Light is in Them: ${nm(t)} walks ${fmt(used)} towards ${nm(m)}.`, m.side); }
  else log(`A Fell Light is in Them: ${nm(t)} is held but cannot move closer.`, m.side);
  tray('A Fell Light is in Them', groups);
}
/* Kardûsh the Firecaller: Heart of Darkness and Shadow Pawn, at the start of the Move Phase */
async function kardushRites() {
  for (const k of G.models.filter(o => o.alive && (flag(o, 'heartDark') || flag(o, 'shadowPawn')))) {
    const s = k.side, ai = isAI(s), spent = o => (U(o).mwf || [0, 0])[1] - o.W;
    const wraiths = alive(s).filter(o => kwHas(o, 'Ringwraith') && edge(o, k) <= 6 && spent(o) > 0);
    if (flag(k, 'shadowPawn') && wraiths.length) {
      let w = null;
      if (ai) w = window.AI && AI.shadowPawn ? AI.shadowPawn(k, wraiths) : null;
      else { const r = await ask(`<h3>Shadow Pawn</h3><p>${esc(nm(k))} may give his life: one friendly Ringwraith within 6″ regains D6 Will points spent earlier.</p><div class="btnrow col">${wraiths.map(o => `<button data-v="${o.id}">${esc(nm(o))} · ${o.W} of ${(U(o).mwf || [0, 0])[1]} Will left</button>`).join('')}<button class="seal" data-v="n">Not now</button></div>`, s); w = r.v === 'n' ? null : G.models[+r.v] || null; }
      if (w) {
        const r = d6(), back = Math.min(r, spent(w)); w.W += back;
        tray('Shadow Pawn', [{ label: `Shadow Pawn: ${nm(w)} regains D6 Will`, side: s, dice: [r], ok: true, res: `+${back} Will` }]);
        log(`Shadow Pawn: ${nm(k)} is consumed; ${nm(w)} regains ${back} Will.`, s); kill(k, 'is consumed by the shadow (Shadow Pawn)'); continue;
      }
    }
    if (flag(k, 'heartDark') && spent(k) > 0) {
      const orcs = alive(s).filter(o => !isHero(o) && kwHas(o, 'Orc') && edge(o, k) <= 6 && !o.undeployed);
      if (!orcs.length) continue;
      let o = null;
      if (ai) o = window.AI && AI.heartDark ? AI.heartDark(k, orcs) : null;
      else { const r = await ask(`<h3>Heart of Darkness</h3><p>${esc(nm(k))} may sacrifice a friendly Orc Warrior within 6″ to regain D3 Will points (${k.W} of ${(U(k).mwf || [0, 0])[1]} left).</p><div class="btnrow col">${orcs.slice(0, 8).map(q => `<button data-v="${q.id}">${esc(nm(q))} · ${fmt(edge(k, q))}</button>`).join('')}<button class="seal" data-v="n">Not now</button></div>`, s); o = r.v === 'n' ? null : G.models[+r.v] || null; }
      if (o) {
        const r = d3(), back = Math.min(r, spent(k)); k.W += back;
        tray('Heart of Darkness', [{ label: `Heart of Darkness: ${nm(k)} regains D3 Will`, side: s, dice: [r], ok: true, res: `+${back} Will` }]);
        kill(o, `is sacrificed by ${nm(k)} (Heart of Darkness)`); log(`Heart of Darkness: ${nm(k)} regains ${back} Will.`, s);
      }
    }
  }
}
/* Crown of Morgul: once per game, at the start of a Fight Phase, the Witch-king's blade ignites until the end of the turn */
async function crownFire() {
  for (const m of G.models.filter(o => o.alive && flag(o, 'crown') && !o.crownUsed)) {
    if (!G.fights.some(f => f[m.side].includes(m.id))) continue;   // only worth it when he fights
    let go;
    if (isAI(m.side)) go = window.AI && AI.crownFire ? AI.crownFire(m) : true;
    else go = (await ask(`<h3>Crown of Morgul</h3><p>Once per game: ignite ${esc(nm(m))}'s blade? Until the end of the turn, every model Wounded by his Strikes is Set Ablaze.</p><div class="btnrow"><button class="seal" data-v="y">Ignite the blade</button><button data-v="n">Not now</button></div>`, m.side)).v === 'y';
    if (!go) continue;
    m.crownUsed = 1; m.crownLit = G.turn; log(`${nm(m)}'s blade bursts into pale flame (Crown of Morgul).`, m.side); G.ver++;
  }
}
/* Will of Evil: in the End Phase a Ringwraith that was in a Combat this turn loses 1 Will, unless it fought an Invisible model; at 0 it is banished */
function willOfEvilEnd() {
  for (const m of alive().filter(o => flag(o, 'willOfEvil'))) {
    const fs = (G.fights || []).filter(f => f[m.side].includes(m.id) || f.sup[m.side].includes(m.id));
    if (!fs.length) continue;
    if (fs.some(f => f[other(m.side)].some(i => G.models[i].ringOn))) { log(`Will of Evil: ${nm(m)} fought an Invisible foe and keeps its Will.`, m.side); continue; }
    if (flag(m, 'sundered') && !fs.some(f => f.lost === m.side)) { log(`Armour of the Sundered Land: ${nm(m)}'s side lost no Combat, so he keeps his Will.`, m.side); continue; }
    m.W = Math.max(0, m.W - 1); log(`Will of Evil: ${nm(m)} gives up a Will point for fighting (${m.W} left).`, m.side);
    banishWill(m);
  }
}
/* ================= The Great Eye (Army of the Great Eye) =================
   A 25mm Great Eye Marker starts in the army's deployment zone. At the end of each Move Phase its owner rolls a D6: on a 2+ the owner
   places it anywhere within 6" of where it was, on a 1 the opponent places it within 12". It never overlaps a model's base (models may end
   on it). Friends treat it as a banner; enemies within 3" suffer -1 to Courage and Intelligence Tests. An enemy Ringbearer (not Sauron)
   wearing the Ring within 3" of it in the End Phase is slain on a 3+. */
const eyeNear = m => !!(G && G.props && G.props.some(o => o.kind === 'greatEye' && !o.gone && o.owner !== m.side && Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= 3 + 1e-6));
const eyeClear = (x, z) => Math.abs(x) <= HALF - .5 && Math.abs(z) <= HALF - .5 && !G.models.some(m => m.alive && !hiddenM(m) && m.on == null && Math.hypot(x - m.x, z - m.z) < m.r + .5);
function placeGreatEye() {
  for (const side of ['good', 'evil']) {
    if (G.sides[side].key !== 'AGE') continue;
    const sg = edgeSg(side), cz = sg * (HALF - zoneDepth() / 2);
    let x = 0, z = cz;
    for (let k = 0; k < 300 && !eyeClear(x, z); k++) { const a = k * 2.39996, rr = .3 * Math.sqrt(k); x = Math.sin(a) * rr; z = cz + Math.cos(a) * rr * .5; }
    G.props.push({ id: 450 + (side === 'good' ? 0 : 1), kind: 'greatEye', owner: side, x, z, r: .5 });
  }
}
/* the spots it can go to: a ring of points within reach (and staying put), each with what it would do */
function eyeSpots(o, reach) {
  const out = [{ x: o.x, z: o.z, why: 'stays where it is' }];
  for (let ring = 1; ring <= 4; ring++) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, d = reach * ring / 4, x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d; if (eyeClear(x, z)) out.push({ x, z }); }
  return out;
}
function eyeScore(o, p) {   // for the owner: how many enemies (Heroes and Ringbearers count more) it would watch over
  let v = 0;
  for (const m of alive(other(o.owner))) if (!m.engine && m.on == null && Math.hypot(m.x - p.x, m.z - p.z) - m.r - o.r <= 3) v += (m.ringOn ? 6 : 0) + (isHero(m) ? 2 : 1);
  for (const m of alive(o.owner)) if (!m.engine && engaged(m) && Math.hypot(m.x - p.x, m.z - p.z) - m.r - o.r <= 3) v += .5;
  return v;
}
async function moveGreatEye() {
  for (const o of liveProps().filter(o => o.kind === 'greatEye')) {
    const groups = [], r = d6(), mover = r >= 2 ? o.owner : other(o.owner), reach = r >= 2 ? 6 : 12;
    groups.push({ label: 'The Great Eye', side: o.owner, dice: [r], ok: r >= 2, res: r >= 2 ? `${SIDE[o.owner].naam} moves it (6″)` : `Sauron is distracted: ${SIDE[mover].naam} moves it (12″)` });
    tray('The Great Eye', groups);
    const spots = eyeSpots(o, reach);
    let p;
    if (isAI(mover)) p = window.AI && AI.greatEye ? AI.greatEye(o, spots, mover) : spots.slice().sort((a, b) => (mover === o.owner ? -1 : 1) * (eyeScore(o, a) - eyeScore(o, b)))[0];
    else {
      // offer the useful spots: next to each enemy model in reach (for the owner) or as far from its own models as it can go (for the opponent)
      const opts = [];
      const add = (q, t) => { if (q && !opts.some(z => Math.hypot(z.x - q.x, z.z - q.z) < .8)) opts.push(Object.assign({ txt: t }, q)); };
      add(spots[0], 'Leave it where it is');
      const ranked = spots.slice(1).map(q => ({ q, v: eyeScore(o, q) })).sort((a, b) => mover === o.owner ? b.v - a.v : a.v - b.v);
      for (const { q, v } of ranked.slice(0, 30)) { if (opts.length >= 7) break; const foes = alive(other(o.owner)).filter(m => m.on == null && !m.engine && Math.hypot(m.x - q.x, m.z - q.z) - m.r - o.r <= 3); add(q, `${fmt(Math.hypot(q.x - o.x, q.z - o.z))} away · watches ${foes.length ? foes.slice(0, 3).map(nm).join(', ') + (foes.length > 3 ? ` +${foes.length - 3}` : '') : 'no one'}`); }
      const a = await ask(`<h3>The Great Eye</h3><p>${mover === o.owner ? 'Place' : 'Sauron is distracted: you place'} the Great Eye Marker within ${reach}″ of where it is. ${mover === o.owner ? 'Enemies within 3″ of it suffer −1 to Courage and Intelligence Tests; your models treat it as a banner.' : 'Move it away from your models.'}</p><div class="btnrow col">${opts.map((q, i) => `<button data-v="${i}" ${i ? '' : 'class="seal"'}>${esc(q.txt)}</button>`).join('')}</div>`, mover);
      p = opts[+a.v] || spots[0];
    }
    if (p && (p.x !== o.x || p.z !== o.z)) { log(`${SIDE[mover].naam} moves the Great Eye ${fmt(Math.hypot(p.x - o.x, p.z - o.z))}.`, o.owner); o.x = p.x; o.z = p.z; }
    G.ver++; refresh();
  }
}
function greatEyeRing() {
  for (const o of liveProps().filter(o => o.kind === 'greatEye')) for (const m of alive(other(o.owner)).filter(m => m.ringOn && m.uid !== 'sauron' && Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= 3 + 1e-6)) {
    const r = d6(); tray('The Great Eye', [{ label: `${nm(m)} wears the Ring under the Eye (3+ he succumbs)`, side: o.owner, dice: [r], ok: r >= 3, res: r >= 3 ? 'succumbs' : 'resists' }]);
    if (r >= 3) kill(m, 'succumbs to Sauron under the Great Eye');
  }
}
/* ================= Siege Engines (Rules Manual 2024, p.150-153) =================
   An engine is a model (m.engine) that never Activates, has no Control Zone, is never Engaged and never counts as a model.
   Its crew (m.siegeOf = engine id; the Siege Veteran is a Minor Hero) work it from base contact. */
const baseTouch = (a, b) => edge(a, b) <= .06;   // plain base contact (touching() leaves engines and War Beast riders out)
const engOf = e => U(e).engine;
/* Siege Targets are hit where they are aimed; everything else is a Battlefield Target and the shot may scatter */
const siegeTarget = t => !!(flag(t, 'warBeast') || flag(t, 'colossal') || (t.engine && engOf(t).large));
/* the models that fire it: as many as it needs (two for a Large engine, one for a Small), its own crew first */
const carriesCatapult = m => !!flag(m, 'catapult');   // the Gundabad Catapult Troll: a model that shoots as a Siege Engine, without crew
function siegeFiring(e) {
  if (carriesCatapult(e)) return [e];
  const k = engOf(e).large ? 2 : 1;
  const ok = alive(e.side).filter(o => o !== e && !o.engine && o.on == null && baseTouch(o, e) && !engaged(o) && !o.fx.transfix && !o.paralysed);
  const rank = o => (o.siegeOf === e.id ? 0 : 10) + (engOf(e).trollLoader && o.uid === 'catapult_troll' ? -2 : 0) + (isHero(o) ? -1 : 0);
  return ok.sort((a, b) => rank(a) - rank(b)).slice(0, k);
}
/* its crew's Shoot value: the worst of those who fire it. Siege crew can work any engine of their army; anyone else counts as untrained, 6+ */
const crewShoot = (e, crew) => Math.max(...crew.map(o => o.siegeOf != null ? S(o).sh : 6)) + (e.st.rotated ? 1 : 0);
const vetOf = (e, crew) => crew.find(o => isHero(o) && o.siegeOf === e.id && flag(o, 'siegeVet'));
/* Rapid Fire (Gondor Avenger Bolt Thrower): D6 shots a turn, each a normal shooting attack (doShoot). Swift Reload rolls two dice and takes the highest */
function rapidShots(e, groups) {
  const dice = e.ammo && e.ammo.swift ? [d6(), d6()] : [d6()], n = e.st.rapid = Math.max(...dice);
  groups.push({ label: `Rapid Fire: ${nm(e)}${dice.length > 1 ? ' (Swift Reload: the highest of two)' : ''}`, side: e.side, dice, ok: true, res: `${n} shot${n > 1 ? 's' : ''}` });
  log(`${nm(e)}: Rapid Fire, ${n} shot${n > 1 ? 's' : ''} this turn.`, e.side);
}
function engineCanShoot(e) {
  const k = engOf(e).large ? 2 : 1;
  if ((e.st.shots || 0) >= (engOf(e).rapid && e.st.rapid || 1)) return 'has already shot';
  if (e.st.moved) return 'was moved this turn';
  if (alive(other(e.side)).some(o => baseTouch(o, e))) return 'an enemy is in base contact with it';
  if (siegeFiring(e).length < k) return `needs ${k} crew in base contact who are not in a fight`;
  return '';
}
/* the 45° Arc of Sight straight ahead of the engine */
function inArc(e, t) { const a = Math.atan2(t.x - e.x, t.z - e.z), d = Math.hypot(t.x - e.x, t.z - e.z) || 1, w = Math.PI / 8 + Math.atan(t.r / d); let k = a - e.rot; while (k > Math.PI) k -= Math.PI * 2; while (k < -Math.PI) k += Math.PI * 2; return Math.abs(k) <= w; }
function siegeInfo(e, t) {
  const E = engOf(e);
  if (E.rapid) {   // it shoots as a normal missile weapon does, but still only within its Arc of Sight
    const i = shotInfoPlain(e, t);
    if (t.side === e.side) i.err = 'choose an enemy'; else if (!i.err && !inArc(e, t)) i.err = 'outside its 45° Arc of Sight: turn it in the Move Phase';
    return i;
  }
  const r = edge(e, t), l = los(e, t);
  let err = '';
  const eng = engaged(t);
  const seen = l.vis > 0 || (E.arcing && alive(e.side).some(o => o !== e && !o.engine && canSee(o, t)));
  if (t.side === e.side) err = 'choose an enemy';
  else if (r < E.min) err = `too close (at least ${E.min}″)`;
  else if (r > E.max) err = `out of range (${E.max}″)`;
  else if (!carriesCatapult(e) && !inArc(e, t)) err = 'outside its 45° Arc of Sight: turn it in the Move Phase';
  else if (!seen) err = E.arcing ? 'no friendly model can see the target' : 'no line of sight';
  else if (eng && e.side === 'good') err = 'Good never shoots into a fight';
  else if (e.side === 'good' && E.area && alive('good').some(o => edge(o, t) <= 2)) err = 'a friend is too close to the target';
  const inway = E.arcing ? [] : shotInfoPlain(e, t).inway;
  if (!err && e.side === 'good' && inway.some(o => o.side === 'good')) err = 'a friend is in the way';
  return { err, r, l, inway, eng };
}
function shotInfoPlain(m, e) { const k = m.engine; m.engine = 0; try { return shotInfo(m, e); } finally { m.engine = k; } }
/* someone picks a model from a list (the opponent, for scatter); AI players pick for themselves */
async function pickModel(side, title, text, list, may) {
  if (isAI(side)) return window.AI && AI.siegeScatter ? AI.siegeScatter(side, list, may) : (may ? null : list.sort((a, b) => (U(a).pts || 0) - (U(b).pts || 0))[0]);
  const r = await ask(`<h3>${esc(title)}</h3><p>${text}</p><div class="btnrow col">${list.map((o, i) => `<button data-v="${i}">${esc(nm(o))} (${SIDE[o.side].naam})</button>`).join('')}${may ? '<button data-v="x" class="seal">No one: the shot misses</button>' : ''}</div>`, side);
  return r.v === 'x' ? null : list[+r.v];
}
/* Ballistae Assault (Corsair Fleets): once both sides have deployed, before the first turn, one Corsair Ballista may make a shooting attack */
async function ballistaeAssault() {
  for (const side of ['good', 'evil']) {
    if (G.sides[side].key !== 'COR') continue;
    const shots = [];
    for (const e of alive(side).filter(m => m.uid === 'cor_ballista' && !engineCanShoot(m)))
      for (const t of alive(other(side)).filter(t => !hiddenM(t) && t.on == null && !siegeInfo(e, t).err)) shots.push({ e, t });
    if (!shots.length) continue;
    const worth = t => (t.engine ? 0 : U(t).pts || 0) + (isHero(t) ? 1000 : 0);
    shots.sort((a, b) => worth(b.t) - worth(a.t) || edge(a.e, a.t) - edge(b.e, b.t));
    let k = 0;
    if (!isAI(side)) {
      const seen = new Set(), list = shots.map((s, i) => ({ s, i })).filter(({ s }) => { const key = s.e.id + nm(s.t); return seen.has(key) ? false : seen.add(key); });   // one button for each kind of target: its nearest model
      const v = (await ask(`<h3>Ballistae Assault</h3><p>Before the first turn one Corsair Ballista may shoot. Choose its target.</p><div class="btnrow col">${list.map(({ s, i }) => `<button data-v="${i}">${esc(nm(s.t))} (${fmt(edge(s.e, s.t))})</button>`).join('')}<button data-v="x" class="seal">Do not shoot</button></div>`, side)).v;
      if (v === 'x') continue;
      k = +v;
    }
    const was = [G.phase, G.active, G.sh];
    log('Ballistae Assault: a Corsair Ballista shoots before the battle begins.', side);
    G.phase = 'shoot'; G.active = side; G.sh = { sub: 'normal' };
    try { await doSiegeShot(shots[k].e, shots[k].t); } finally { [G.phase, G.active, G.sh] = was; }
  }
}
async function doSiegeShot(e, t) {
  const why = canShoot(e); if (why) return flash(`${nm(e)}: ${why}.`);
  const info = siegeInfo(e, t); if (info.err) return flash('Cannot shoot: ' + info.err);
  const E = engOf(e), crew = siegeFiring(e), vet = vetOf(e, crew), foe = other(e.side);
  // the War Catapult may hurl Severed Heads instead
  let heads = false;
  if (e.ammo && e.ammo.heads) heads = isAI(e.side) ? !!(window.AI && AI.siegeHeads && AI.siegeHeads(e, t)) : (await ask(`<h3>${esc(nm(e))}: ammunition</h3><div class="btnrow col"><button class="seal" data-v="rock">Rocks (Strength ${E.s})</button><button data-v="heads">Severed Heads: the target and every enemy within 3″ take a Courage Test or flee</button></div>`, e.side)).v === 'heads';
  const aim = t.howdah && t.howdah.w > 0 && !heads ? await aimHowdah(e, t) : 'rider';
  busy = true;
  const groups = [];
  e.st.shots = 1; e.st.shot = 1; for (const c of crew) c.st.shot = 1;
  arrowFx(e, t);
  // the Catapult Troll shoots by itself: after any Move it only hits on a natural 6, and it turns to a target outside its arc
  const own = carriesCatapult(e), trained = o => own || o.siegeOf != null, turned = e.st.rotated || (own && !inArc(e, t)), only6 = own && e.st.moved > 0;
  if (own) { e.rot = Math.atan2(t.x - e.x, t.z - e.z); snapRot(e); }
  // To Hit with the crew's Shoot value (the worst of the firing crew; untrained crew count as 6+), 1 worse if it was turned
  let need = only6 ? 6 : Math.max(...crew.map(o => trained(o) ? S(o).sh : 6)) + (turned ? 1 : 0) + (warded(t, e.side) ? 1 : 0);
  let h = d6();
  const troll = E.trollLoader && crew.some(o => o.uid === 'catapult_troll');
  if (troll && h < need && h < 6) { groups.push({ label: 'Troll Loader: re-roll the To Hit roll', side: e.side, dice: [h] }); h = d6(); }
  const nat = h;
  if (vet && h < need && h < 6) h = await askMight(vet, h, Math.min(6, need), 'To Hit roll');
  const hit = nat === 6 || h >= need;
  const crewTxt = own ? (only6 ? 'moved: natural 6 only' : 'no crew needed') : crew.map(o => trained(o) ? nm(o) : nm(o) + ' (untrained, 6+)').join(', ');
  groups.push({ label: `${nm(e)} shoots (${Math.min(6, need)}+${turned && !only6 ? ', turned this turn' : ''}) · ${crewTxt}`, side: e.side, dice: [h], ok: hit, res: hit ? 'hit' : 'miss' });
  if (own && nat === 1 && engaged(e)) { groups.push({ label: `The Catapult malfunctions: ${nm(e)} suffers a Wound`, side: e.side, dice: [] }); log(`The Catapult malfunctions in the press of the fight: ${nm(e)} suffers a Wound.`, e.side); await wound(e, 'rider', null, groups); }
  if (!hit) { log(`${nm(e)}'s shot goes wide.`, e.side); tray('Siege Engine', groups); busy = false; afterAction(); return true; }
  // a Battlefield Target: roll on the Scatter Table
  let act = t;
  if (!siegeTarget(t)) {
    let sc = d6(); if (vet && sc < 6) sc = await askMight(vet, sc, 6, 'Scatter roll (6 = Dead On)');
    const rad = E.accurate ? 3 : 6;
    const near = side => G.models.filter(o => o.alive && o !== t && !hiddenM(o) && o.on == null && !siegeTarget(o) && (!side || o.side === side) && edge(o, t) <= rad && (E.arcing || canSee(e, o)));
    if (sc === 1) {
      const pick = await pickModel(foe, 'Wide of the Mark', `${esc(SIDE[foe].naam)} may choose any Battlefield Target within ${rad}″ of ${esc(nm(t))}, from either army, to be hit instead — or let the shot miss.`, near(null), true);
      groups.push({ label: 'Scatter: Wide of the Mark', side: e.side, dice: [sc], ok: !!pick, res: pick ? nm(pick) : 'misses' });
      if (!pick) { log(`${nm(e)}'s shot falls wide of the mark.`, e.side); tray('Siege Engine', groups); busy = false; afterAction(); return true; }
      act = pick;
    } else if (sc <= 5) {
      const list = near(foe), pick = list.length ? await pickModel(foe, 'Slight Deviation', `${esc(SIDE[foe].naam)} chooses which of its own models within ${rad}″ of ${esc(nm(t))} is hit instead.`, list, false) : null;
      groups.push({ label: 'Scatter: Slight Deviation', side: e.side, dice: [sc], ok: true, res: pick ? nm(pick) : 'Dead On' });
      if (pick) act = pick;
    } else groups.push({ label: 'Scatter: Dead On', side: e.side, dice: [sc], ok: true, res: nm(t) });
  }
  // In The Way: a Direct Shot makes the usual tests; an Arcing Shot only the Howdah above a War Beast
  let part = act === t && aim === 'howdah' ? 'howdah' : 'rider';
  if (!E.arcing) {
    const iw = shotInfoPlain(e, act);
    for (const p of iw.l.pieces) { const r = d6(); const ok = r >= 4; groups.push({ label: `In The Way: ${p.label}`, side: e.side, dice: [r], ok, res: ok ? 'past it' : 'blocked' }); if (!ok) { act = null; break; } }
    if (act) for (const o of iw.inway) { const r = d6(); const ok = r >= 4; groups.push({ label: `In The Way: ${nm(o)}`, side: e.side, dice: [r], ok, res: ok ? 'past it' : 'hit' }); if (!ok) { act = o; part = 'rider'; break; } }
  }
  if (act && E.arcing && part === 'rider' && act.howdah && act.howdah.w > 0) { const r = d6(), ok = r >= 4; groups.push({ label: 'In The Way: the Howdah', side: e.side, dice: [r], ok, res: ok ? 'past it' : 'the Howdah' }); if (!ok) part = 'howdah'; }
  if (!act) { log(`${nm(e)}'s shot is stopped on the way.`, e.side); tray('Siege Engine', groups); busy = false; afterAction(); return true; }
  log(`${nm(e)} hits ${part === 'howdah' ? 'the Howdah of ' : ''}${nm(act)}${act !== t ? ' (the shot scattered)' : ''}.`, e.side);
  const src = vet || e;
  if (heads) {
    // Severed Heads: no To Wound roll; the target and every enemy within 3" take a Courage Test or flee
    const hit3 = [act].concat(alive(foe).filter(o => o !== act && !o.engine && o.on == null && edge(o, act) <= 3));
    G.headsN = (G.headsN || 0) + 1;
    for (const o of hit3) if (o.alive && o.side === foe && !(await courage(o, 'heads' + G.headsN, groups))) kill(o, 'flees in horror from the severed heads');
  } else if (siegeTarget(act) || part === 'howdah') {
    // a Siege Target: one Wound (Wall-breaker: the best of two rolls and D3 Wounds); Flaming Ammunition re-rolls a failed roll
    const D = partD(act, part), nd = woundNeed(E.s, D);
    let ok = false;
    if (nd) {
      const one = () => { let v = Math.max(d6(), E.wallBreaker ? d6() : 0); if (E.bladed && v === 1) { groups.push({ label: 'Bladed Bolts: re-roll the 1 To Wound', side: e.side, dice: [1] }); v = d6(); } return v; };
      const roll = async () => { let v = one(); if (vet && v < nd[0]) v = await askMight(vet, v, nd[0], 'To Wound roll'); let good = v >= nd[0]; if (good && nd[1]) { let v2 = one(); good = v2 >= nd[1]; } return { v, good }; };
      let r = await roll(); if (!r.good && e.ammo && e.ammo.flame) { groups.push({ label: 'Flaming Ammunition: re-roll the failed To Wound roll', side: e.side, dice: [r.v] }); r = await roll(); }
      ok = r.good; groups.push({ label: `Wound S${E.s} → ${part === 'howdah' ? 'the Howdah' : nm(act)} (D${D}${E.wallBreaker ? ', Wall-breaker: best of two' : ''})`, side: e.side, dice: [r.v], ok, res: ok ? 'wound' : 'no wound' });
    } else groups.push({ label: `Wound S${E.s} vs D${D}`, side: 'n', dice: [], ok: false, res: 'cannot wound' });
    if (ok) { const n = E.wallBreaker ? d3() : 1; if (n > 1) groups.push({ label: `Wall-breaker: ${n} Wounds`, side: e.side, dice: [n] }); for (let k = 0; k < n && act.alive; k++) await wound(act, part, src, groups); }
  } else {
    // a Battlefield Target is knocked Prone, and a Wound slays it outright (half its Wounds when its Defence or Wounds is 10 or more)
    const big = U(act).stats[4] >= 10 || act.wMax >= 10, cav = isCav(act);
    const piercing = E.piercing && S(act).s <= 5;
    if (!flag(act, 'immovable') && !act.engine) { knockDown(act); groups.push({ label: `${nm(act)} is knocked Prone by the shot`, side: e.side, dice: [] }); }
    await woundRoll({ src, str: E.s, tgt: act, part: 'rider', slay: big ? 0 : 1, mult: big ? Math.floor(act.wMax / 2) : 0, noMight: !vet, natReroll: !!E.bladed, groups, label: `Wound S${E.s} → ${nm(act)}` });
    if (act.alive && passOn(act)) await woundRoll({ src, str: E.s, tgt: act, part: 'pass', slay: 1, noMight: !vet, natReroll: !!E.bladed, groups, label: `Wound S${E.s} → ${UNITS[act.pass.uid].name}` });
    if (cav && act.alive && isCav(act)) await woundRoll({ src, str: E.s, tgt: act, part: 'mount', slay: 1, noMight: !vet, natReroll: !!E.bladed, groups, label: `Wound S${E.s} → ${MOUNTS[act.mount.key].naam}` });
    if (piercing && act.alive) await flingBack(e, act, groups);
    // Area Effect: every other model within 2" suffers a Strength 5 hit and, if it survives, is knocked Prone
    if (E.area) for (const o of G.models.filter(o => o.alive && o !== act && o.on == null && !hiddenM(o) && edge(o, act) <= 2)) {
      await woundRoll({ src, str: 5, tgt: o, noMight: 1, groups, label: `Area Effect S5 → ${nm(o)}` });
      if (o.alive && !o.prone && !flag(o, 'immovable') && !o.engine) knockDown(o);
    }
  }
  tray('Siege Engine', groups);
  G.ver++; busy = false; afterAction();
  return true;
}
/* Piercing Shot: a model of Strength 5 or less is flung D6" straight away from the engine; models it passes over suffer a
   Strength 5 hit and are knocked Prone; hitting impassable terrain or a model of Strength 6+ stops it, and both suffer a Strength 6 hit */
async function flingBack(e, t, groups) {
  const n = d6(), dx = (t.x - e.x) / (Math.hypot(t.x - e.x, t.z - e.z) || 1), dz = (t.z - e.z) / (Math.hypot(t.x - e.x, t.z - e.z) || 1);
  groups.push({ label: `Piercing Shot: ${nm(t)} is flung back`, side: e.side, dice: [n], ok: true, res: n + '″' });
  const passed = new Set(); let x = t.x, z = t.z, stopBy = null, wall = '';
  for (let d = .1; d <= n + 1e-6; d += .1) {
    const nx = t.x + dx * d, nz = t.z + dz * d;
    if (Math.abs(nx) > HALF - t.r || Math.abs(nz) > HALF - t.r) { wall = 'the board edge'; break; }
    const tb = terrainBlock(nx, nz, t.r, 1); if (tb) { wall = tb; break; }
    const o = G.models.find(o => o.alive && o !== t && o.on == null && !hiddenM(o) && Math.hypot(nx - o.x, nz - o.z) < o.r + t.r - .05);
    if (o && S(o).s >= 6) { stopBy = o; break; }
    if (o) passed.add(o.id);
    x = nx; z = nz;
  }
  for (const id of passed) { const o = G.models[id]; await woundRoll({ str: 5, tgt: o, noMight: 1, groups, label: `Flung into ${nm(o)}: S5` }); if (o.alive && !flag(o, 'immovable')) knockDown(o); }
  if (stopBy || (wall && wall !== 'the board edge')) {
    await woundRoll({ str: 6, tgt: t, noMight: 1, natReroll: !!engOf(e).bladed, groups, label: `${nm(t)} slams into ${stopBy ? nm(stopBy) : 'the ' + wall}: S6` });
    if (stopBy) await woundRoll({ str: 6, tgt: stopBy, noMight: 1, natReroll: !!engOf(e).bladed, groups, label: `${nm(stopBy)} is struck by ${nm(t)}: S6` });
  }
  if (t.alive) {
    // land clear of other models
    if (blockedAt(x, z, t, 0)) for (let k = 1; k < 120; k++) { const a = k * 2.39996, rr = .2 * Math.sqrt(k), px = x + Math.sin(a) * rr, pz = z + Math.cos(a) * rr; if (!blockedAt(px, pz, t, 0)) { x = px; z = pz; break; } }
    t.x = x; t.z = z; if (!t.prone && !flag(t, 'immovable')) knockDown(t); snap(t);
  }
  G.ver++;
}
/* moving or turning an engine: the models that started the Move Phase touching it push it, all at once, up to the Move of the slowest */
function enginePushers(e) { return (e.st.pushers || []).map(i => G.models[i]).filter(o => o && o.alive && baseTouch(o, e) && o.st.act !== 2 && !o.st.moved && !engaged(o) && !o.prone && !o.fx.transfix && !o.paralysed && o.side === e.side); }
function engineMoveWhy(e) {
  if (G.phase !== 'move' || e.side !== G.active) return 'not now';
  if (U(e).flags.static) return 'it is Static';
  if (e.st.moved || e.st.rotated) return 'it has already been moved this turn';
  if (alive(other(e.side)).some(o => baseTouch(o, e))) return 'an enemy is in base contact with it';
  const ps = enginePushers(e), n = ps.reduce((t, o) => t + (isMonster(o) ? 3 : 1), 0), k = engOf(e).large ? 3 : 2;
  if (n < k) return `it needs ${k} models that touched it at the start of the Move Phase and have not acted (Monsters count as three); it has ${n}`;
  return '';
}
async function engineOrder(e, x, z) {
  const why = engineMoveWhy(e); if (why) return flash(`${nm(e)}: ${why}.`);
  const r = await ask(`<h3>${esc(nm(e))}</h3><p>Its crew push it as one: it can move up to ${fmt(Math.min(...enginePushers(e).map(o => S(o).mv)))} or just turn. A moved engine cannot shoot this turn; a turned one shoots at −1 To Hit.</p><div class="btnrow col"><button class="seal" data-v="turn">Turn it to face there</button><button data-v="move">Push it there</button><button data-v="x">Cancel</button></div>`, e.side);
  if (r.v === 'x') return;
  return moveEngine(e, x, z, r.v === 'turn');
}
async function moveEngine(e, x, z, turnOnly) {
  const why = engineMoveWhy(e); if (why) return flash(`${nm(e)}: ${why}.`);
  const ps = enginePushers(e), mv = Math.min(...ps.map(o => S(o).mv)), ang = Math.atan2(x - e.x, z - e.z);
  let d = turnOnly ? 0 : Math.min(mv, Math.hypot(x - e.x, z - e.z));
  // the engine and its pushers move as one group: try the whole group k inches on, then put it back
  const dx = Math.sin(ang), dz = Math.cos(ang), grp = [e, ...ps], ok = k => {
    for (const o of grp) { o.x += dx * k; o.z += dz * k; }
    const bad = inDifficult(e.x, e.z) || grp.some(o => blockedAt(o.x, o.z, o, 1));
    for (const o of grp) { o.x -= dx * k; o.z -= dz * k; }
    return !bad;
  };
  // a straight push, stopped short of anything it cannot cross (Difficult Terrain, barriers, models)
  let go = 0; for (let k = .1; k <= d + 1e-6; k += .1) { if (!ok(k)) break; go = k; }
  d = go;
  const pts = [[e.x, e.z], [e.x + dx * d, e.z + dz * d]];
  e.rot = ang;
  if (d > .05) { e.x += dx * d; e.z += dz * d; e.st.moved = d; for (const o of ps) { const p0 = [[o.x, o.z]]; o.x += dx * d; o.z += dz * d; o.rot = ang; animPath(o, p0.concat([[o.x, o.z]])); } animPath(e, pts); }
  else { e.st.rotated = 1; snap(e); }
  for (const o of ps) { o.st.act = 2; o.st.moved = Math.max(o.st.moved || 0, d || .001); }
  log(d > .05 ? `${ps.map(nm).join(', ')} push the ${nm(e)} ${fmt(d)}.` : `${ps.map(nm).join(', ')} turn the ${nm(e)}.`, e.side);
  G.ver++; afterAction();
  return true;
}
/* the NPC turns its engines towards a target they cannot yet bear on */
async function aiEngines(side) {
  if (!isAI(side)) return;
  for (const e of alive(side).filter(m => m.engine)) {
    if (engineMoveWhy(e)) continue;
    const E = engOf(e), foes = alive(other(side)).filter(o => !o.engine && o.on == null && edge(e, o) >= E.min && edge(e, o) <= E.max);
    if (!foes.length || foes.some(o => inArc(e, o) && !siegeInfo(e, o).err)) continue;
    // towards the target that brings the most enemies it could then shoot into its arc; the nearest enemy when it can shoot nobody
    const rot = e.rot, face = o => { e.rot = Math.atan2(o.x - e.x, o.z - e.z); };
    foes.sort((a, b) => edge(e, a) - edge(e, b));
    const clear = foes.filter(o => { face(o); return !siegeInfo(e, o).err; }), n = o => { face(o); return clear.filter(q => inArc(e, q)).length; };
    const t = clear.length ? clear.map(o => ({ o, n: n(o) })).reduce((a, b) => b.n > a.n ? b : a).o : foes[0];
    e.rot = rot;
    await moveEngine(e, t.x, t.z, true);
  }
}
/* End Phase: an enemy in base contact with a Siege Engine that did nothing but move this turn (no shooting, casting or fighting,
   and no power cast on it) disables it */
function disableEngines() {
  const fought = new Set(); for (const f of G.fights || []) for (const k of ['good', 'evil']) { for (const i of f[k]) fought.add(i); for (const i of (f.sup && f.sup[k]) || []) fought.add(i); }
  for (const e of alive().filter(m => m.engine)) {
    const by = alive(other(e.side)).find(o => !o.engine && o.on == null && baseTouch(o, e) && !o.st.shot && !o.st.shots && !o.st.cast && !o.st.powered && !fought.has(o.id));
    if (by) { kill(e, `is disabled by ${nm(by)}`); }
  }
}
/* ================= War Beasts (Rules Manual 2024, p.92-97) =================
   A War Beast is a model of its own (flag warBeast) with a Commander riding it (m.on = the Beast's id, Beast.cmd = his id).
   Riders sit at fixed seats on the Beast, are never in base contact, have no Control Zone and never move themselves. */
const ridersOf = b => G.models.filter(o => o.alive && o.on === b.id);
window.WT_MODEL = id => G && G.models[id]; window.WT_RIDDEN = b => !!G && G.models.some(o => o.alive && o.on === b.id);   // for figmodel.js: the sculpt with or without a rider
function seatOf(m) { const b = G.models[m.on], s = (b && U(b).seats) || [[0, 0, 2]]; if (!m.seat && b && U(b).neckSeat && U(m).look.style === 'mahud') return U(b).neckSeat; return s[Math.min(m.seat || 0, s.length - 1)]; }
const baseY = m => heightAt(m.x, m.z) + (m.on != null && G && G.models[m.on] ? seatOf(m)[2] : 0);
function syncAboard(b) {
  const c = Math.cos(b.rot), sn = Math.sin(b.rot);
  for (const o of G.models.filter(o => o.on === b.id)) { const [lx, lz] = seatOf(o); o.x = b.x + lz * sn + lx * c; o.z = b.z + lz * c - lx * sn; o.rot = b.rot; }
}
/* the combined Strength of the enemies in base contact with a War Beast (those that charged it) */
const chargedStr = b => alive(other(b.side)).filter(o => touching(o, b)).reduce((t, o) => t + S(o).s, 0);
/* a straight Trample from the Beast's spot in direction ang over dist inches: where it stops and whom it meets on the way.
   Models in the way are listed in order; the Trample goes on past a model only if the Impact Hits slay it. */
function tramplePath(b, ang, dist, done = []) {
  const dx = Math.sin(ang), dz = Math.cos(ang), step = .1, met = [], seen = new Set();
  let x = b.x, z = b.z, why = '';
  for (let d = step; d <= dist + 1e-6; d += step) {
    const nx = b.x + dx * d, nz = b.z + dz * d;
    if (Math.abs(nx) > HALF - b.r || Math.abs(nz) > HALF - b.r) { why = 'edge'; break; }
    const tb = terrainBlock(nx, nz, b.r, 0) || (LEDGES.length && !ledgeAt(b.x, b.z) && ledgeEdge(nx, nz, b.r) ? 'ledge' : ''); if (tb) { why = tb; break; }   // a War Beast does not climb
    const ar = areaAt(nx, nz); if (ar && ar.kind === 'wood') { why = 'woods'; break; }
    const pr = (G.props || []).find(o => !o.gone && !o.carried && !FLATPROP.includes(o.kind) && Math.hypot(nx - o.x, nz - o.z) < o.r + b.r - .02); if (pr) { why = propName(pr); break; }
    for (const o of G.models) if (o.alive && o !== b && o.on == null && !seen.has(o.id) && !hiddenM(o) && Math.hypot(nx - o.x, nz - o.z) < o.r + b.r - .02) { seen.add(o.id); met.push({ id: o.id, x, z, beast: !!flag(o, 'warBeast'), done: done.includes(o.id) }); }
    x = nx; z = nz;
  }
  return { x, z, why, met, dist: Math.hypot(x - b.x, z - b.z) };
}
const trampleMv = b => { const c = G.models[b.cmd]; return S(b).mv + ((c && c.alive && c.fx.hmarch) || b.st.atDouble != null ? 3 : 0); };
async function impactHits(b, o, groups) {
  const [n0, str] = U(b).trample || [3, 6], n = b.bup && b.bup.tusk ? 4 : n0, cav = isCav(o);   // Tusk Weapons: 4 Impact Hits
  for (let i = 0; i < n && o.alive; i++) await woundRoll({ src: b, str, tgt: o, part: 'rider', noMight: 1, groups, label: `Trample S${str} → ${nm(o)}` });
  if (cav && o.alive && isCav(o)) for (let i = 0; i < n && isCav(o); i++) await woundRoll({ src: b, str, tgt: o, part: 'mount', noMight: 1, groups, label: `Trample S${str} → ${MOUNTS[o.mount.key].naam}` });
}
async function beastClash(b, o, groups) {   // two War Beasts meet: three Strength 8 hits each way
  for (let i = 0; i < 3 && o.alive; i++) await woundRoll({ src: b, str: 8, tgt: o, noMight: 1, groups, label: `War Beasts collide S8 → ${nm(o)}` });
  for (let i = 0; i < 3 && b.alive; i++) await woundRoll({ src: o, str: 8, tgt: b, noMight: 1, groups, label: `War Beasts collide S8 → ${nm(b)}` });
}
/* Trample (p.94): pivot to face the point, then move the full Move straight ahead; every model met suffers Impact Hits,
   a survivor stops the Beast in base contact (a charge, if it is an enemy). Two War Beasts suffer three S8 hits each.
   opt.stampede: the opponent has turned it; off the board it is lost with its riders, uncrossable terrain hits it three times at S8. */
async function doTrample(b, tx, tz, opt = {}) {
  const stampede = !!opt.stampede, rampage = !!opt.rampage;   // rampage: after a Heroic Combat (Monstrous Rampage), without a pivot
  if (!stampede && !rampage) {
    const why = canActivate(b, opt.forAI); if (why) return flash(`${nm(b)}: ${why}.`);
    if (b.st.moved) return flash(`${nm(b)} has already moved.`);
    if (b.stampede) return runStampede(b);
    if (!await beginActivation(b)) return;
    // no one riding it: a Courage Test with its own Courage, or it Stampedes at once
    if (!ridersOf(b).length) {
      const groups = []; G.stampN = (G.stampN || 0) + 1;
      const ok = await courage(b, 'riderless' + G.stampN, groups); tray('A War Beast without riders', groups);
      if (!ok) { log(`${nm(b)} has no one to steer it and Stampedes!`, b.side); return runStampede(b); }
    }
  }
  busy = true;
  const groups = [], x0 = b.x, z0 = b.z, cmd = G.models[b.cmd];
  // enemies that charged it are Trampled first, all at once, before it pivots
  const chargers = alive(other(b.side)).filter(o => touching(o, b));
  if (chargers.length) { log(`${nm(b)} tramples the models that charged it.`, b.side); for (const o of chargers) await impactHits(b, o, groups); }
  // pivot: not if its Commander is Transfixed (or otherwise cannot Activate)
  const fixed = !stampede && cmd && cmd.alive && cmd.on === b.id && (cmd.fx.transfix || cmd.paralysed);
  const ang = fixed || rampage ? b.rot : Math.atan2(tx - b.x, tz - b.z);
  if (fixed) log(`${nm(cmd)} cannot steer: ${nm(b)} lumbers straight ahead.`, b.side);
  b.rot = ang;
  const dist = stampede ? S(b).mv : trampleMv(b), path = tramplePath(b, ang, dist, chargers.map(o => o.id)), pts = [[x0, z0]];
  let ex = path.x, ez = path.z, stopBy = null;
  for (const hit of path.met) {
    const o = G.models[hit.id]; if (!o.alive) continue;
    if (hit.done) { stopBy = o; ex = hit.x; ez = hit.z; break; }   // a charger it already Trampled and that still stands in its way
    if (hit.beast) { await beastClash(b, o, groups); stopBy = o; ex = hit.x; ez = hit.z; break; }
    log(`${nm(b)} tramples ${nm(o)}.`, b.side);
    await impactHits(b, o, groups);
    if (!b.alive) break;
    if (o.alive) { stopBy = o; ex = hit.x; ez = hit.z; break; }
  }
  // the Beast stops just in base contact with a survivor
  if (stopBy) { const hx = ex, hz = ez, d = Math.hypot(stopBy.x - ex, stopBy.z - ez) || 1, k = (b.r + stopBy.r + .01) / d; ex = stopBy.x + (ex - stopBy.x) * k; ez = stopBy.z + (ez - stopBy.z) * k; if (blockedAt(ex, ez, b, 0, stopBy)) { ex = hx; ez = hz; } }
  pts.push([ex, ez]);
  b.x = ex; b.z = ez; syncAboard(b); b.st.moved = Math.max(.001, Math.hypot(ex - x0, ez - z0)); G.ver++;
  animPath(b, pts);
  if (stopBy && stopBy.alive && stopBy.side !== b.side && !flag(stopBy, 'warBeast')) { b.st.charged = 1; stopBy.rot = Math.atan2(b.x - stopBy.x, b.z - stopBy.z); snapRot(stopBy); }
  const moved = fmt(Math.hypot(ex - x0, ez - z0));
  log(`${nm(b)} ${stampede ? 'stampedes' : 'tramples'} ${moved}${stopBy && stopBy.alive ? `, stopped by ${nm(stopBy)}` : path.why && !stopBy ? ` and stops (${path.why === 'edge' ? 'the board edge' : path.why})` : ''}.`, b.side);
  if (stampede && b.alive) {
    if (path.why === 'edge' && !stopBy) { log(`${nm(b)} stampedes off the battlefield with all its riders.`, b.side); for (const o of ridersOf(b)) kill(o, 'is carried off the battlefield'); kill(b, 'stampedes off the battlefield'); }
    else if (path.why && path.why !== 'edge' && !stopBy) { for (let i = 0; i < 3 && b.alive; i++) await woundRoll({ str: 8, tgt: b, noMight: 1, groups, label: `Crashes into the ${path.why} S8 → ${nm(b)}` }); }
    b.st.stampeded = 1;
    b.stampede = 0;
  }
  if (groups.length) tray(stampede ? 'Stampede' : 'Trample', groups);
  if (rampage) b.st.act = 2; else if (!stampede) finishActivation(b); else b.st.act = 2;
  busy = false;
  if (!opt.quiet) afterAction();
  return true;
}
/* Stampede (p.97): the opponent turns the Beast to face any direction and it Tramples its full Move */
async function runStampede(b) {
  if (!b.alive) return;
  const foe = other(b.side);
  let ang;
  if (isAI(foe)) ang = window.AI && AI.stampedeDir ? AI.stampedeDir(b) : b.rot + Math.PI;
  else {
    const dirs = [['towards their own lines', Math.atan2(0 - b.x, edgeSg(b.side) * HALF - b.z)], ['straight ahead', b.rot], ['to its left', b.rot + Math.PI / 2], ['to its right', b.rot - Math.PI / 2], ['back the way it came', b.rot + Math.PI]];
    for (const o of alive(b.side).filter(o => o !== b && o.on == null && edge(o, b) <= S(b).mv).slice(0, 4)) dirs.push([`at ${nm(o)}`, Math.atan2(o.x - b.x, o.z - b.z)]);
    const r = await ask(`<h3>${esc(nm(b))} stampedes!</h3><p>You turn the enemy War Beast to face any direction; it then Tramples its full Move (${S(b).mv}″). Off the board it is lost with its riders.</p><div class="btnrow col">${dirs.map(([t], i) => `<button data-v="${i}" ${i ? '' : 'class="seal"'}>${esc(t)}</button>`).join('')}</div>`, foe);
    ang = dirs[+r.v][1];
  }
  log(`${nm(b)} Stampedes: ${SIDE[foe].naam} turns it loose.`, b.side);
  return doTrample(b, b.x + Math.sin(ang) * 10, b.z + Math.cos(ang) * 10, { stampede: true });
}
/* at the start of a side's Activations, its War Beasts that failed a Stampede test must go first and Stampede */
async function stampedes(side) { for (const b of alive(side).filter(m => flag(m, 'warBeast') && m.stampede)) { await runStampede(b); refresh(); } }
/* every Wound a War Beast suffers calls for a Courage Test with its Commander's Courage (Might and Will may help) */
async function stampedeTest(b, groups) {
  if (!b.alive) return;
  const c = G.models[b.cmd], useCmd = c && c.alive && c.on === b.id && !c.fx.transfix && !c.paralysed;
  G.stampN = (G.stampN || 0) + 1;
  const ok = await courage(useCmd ? c : b, 'stampede' + G.stampN, groups, { mod: b.bup && b.bup.foul ? -1 : 0 });   // Foul Temperament: -1
  if (!ok && !b.stampede) { b.stampede = 1; log(`${nm(b)} panics: it will Stampede at the start of its next Activation.`, b.side); }
}
/* models fall from a War Beast or its Howdah: Falling Damage (one S3 hit, one more per full inch beyond their height), then Prone beside it */
async function fallFrom(b, list, groups, why) {
  for (const o of list) {
    if (!o.alive) continue;
    const drop = seatOf(o)[2]; o.on = null;
    let spot = null;
    for (let k = 0; k < 80 && !spot; k++) { const a = k * 2.39996, d = (b.alive ? b.r + o.r + .05 : Math.sqrt(k / 80) * Math.max(0, b.r - o.r)) + Math.floor(k / 16) * .3, x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d; if (!blockedAt(x, z, o, 0, b.alive ? null : b)) spot = [x, z]; }
    if (spot) { o.x = spot[0]; o.z = spot[1]; }
    o.prone = 1; setProne(o); snap(o); refigure(o);
    if (drop > o.height) { const n = 1 + Math.floor(drop - o.height); log(`${nm(o)} falls ${why} (${n} Strength 3 hit${n > 1 ? 's' : ''}).`, o.side); for (let i = 0; i < n && o.alive; i++) await woundRoll({ str: 3, tgt: o, noMight: 1, groups, label: `Falling S3 → ${nm(o)}` }); }
  }
  G.ver++;
}
/* a Howdah reduced to 0 Wounds is destroyed: its riders fall */
async function howdahGone(b, groups) {
  b.howdah.w = 0; log(`The Howdah of ${nm(b)} is destroyed.`, b.side);
  if (b.gear.missile && U(b).archers) b.gear.missile = null;
  await fallFrom(b, ridersOf(b), groups, 'from the wrecked Howdah');
  refigure(b);
}
/* a slain War Beast: its Howdah is destroyed and its riders fall (Plenty of Orcs: the Great Beast's Orc Commander dies with it) */
async function beastSlain(b, groups) {
  for (const o of ridersOf(b)) if (flag(o, 'plentyOrcs')) kill(o, 'dies with the Great Beast');
  await fallFrom(b, ridersOf(b), groups, 'from the dying War Beast');
}
/* shooting at a War Beast with a Howdah: aim at the Beast or at the Howdah */
/* Sharpshooter (Rules Manual p.129): a model that targets a Cavalry model may choose its rider or its Mount.
   The player picks before the shot; the NPC, or a test that answers 'auto', takes the easier part (see easier()). */
async function aimCav(m, e) {
  if (isAI(m.side) || window.WT_TEST_AIMCAV === 'auto') return null;
  const mt = MOUNTS[e.mount.key], rd = partD(e, 'rider'), md = partD(e, 'mount');
  const r = await ask(`<h3>Aim at…</h3><p class="sub">Sharpshooter: ${esc(nm(m).split(',')[0])} may pick the rider or the Mount.</p><div class="btnrow col"><button class="seal" data-v="rider">The rider · ${esc(nm(e).split(',')[0])} · D${rd}</button><button data-v="mount">The ${esc(mt.naam)} · D${md}</button></div>`, m.side);
  return r.v;
}
async function aimHowdah(m, b) {
  if (isAI(m.side)) return window.AI && AI.aimHowdah ? AI.aimHowdah(m, b) : 'rider';
  const r = await ask(`<h3>Aim at…</h3><div class="btnrow col"><button class="seal" data-v="rider">${esc(nm(b))} · D${S(b).d}, ${b.w} Wound${b.w > 1 ? 's' : ''}</button><button data-v="howdah">its Howdah · D${b.howdah.d}, ${b.howdah.w} Wound${b.howdah.w > 1 ? 's' : ''}</button></div>`, m.side);
  return r.v;
}
/* ================= Army of the Great Eye: hero rules ================= */
/* Miasmatic Presence: Warriors (both sides) within 6" of the Tainted using it take no part in Heroic Actions or Stand Fast */
const miasma = m => !isHero(m) && G && G.models && G.models.some(t => t.alive && t.fx.miasma && edge(t, m) <= 6);
/* Gothmog's Right Hand: with his Enforcer within 3", Gothmog may pay a Heroic Move or March with the Enforcer's Will */
const enforcerOf = g => g && g.uid === 'gothmog' ? alive(g.side).find(o => flag(o, 'rightHand') && edge(o, g) <= 3) : null;
const rightHandOK = (m, h) => (h === 'Heroic Move' || h === 'Heroic March') && !!enforcerOf(m) && will(enforcerOf(m)) > 0;
async function rightHand(m, h) {
  if (!rightHandOK(m, h)) return false;
  const e = enforcerOf(m);
  let use = might(m) < heroicCost(m, h);
  if (!use) use = isAI(m.side) ? true : (await ask(`<h3>Gothmog’s Right Hand</h3><p>${esc(nm(m).split(',')[0])} declares a ${h}. Pay with a Will point of ${esc(nm(e))} (${will(e)} left) instead of his own Might?</p><div class="btnrow"><button class="seal" data-v="y">Use the Enforcer’s Will</button><button data-v="n">Spend Gothmog’s Might</button></div>`, m.side)).v === 'y';
  if (!use) return false;
  spendWill(e, 1); log(`${nm(m)} declares ${h}, paid with the Will of ${nm(e)} (Gothmog’s Right Hand).`, m.side);
  return true;
}
/* With Me! and At the Double!: Gothmog may measure from his Enforcer when he is within 3" of him */
const heroReach = (h, o) => { const e = enforcerOf(h); return Math.min(edge(o, h), e ? edge(o, e) : Infinity); };
/* Master of Battle (Gothmog): when an enemy Hero within 6" declares a Heroic Action, on a 2+ he may declare the same one for free */
async function masterOfBattle(dec, phase, groups) {
  const free = new Set();
  for (const g of alive().filter(o => flag(o, 'masterBattle') && !o.fx.transfix && !o.st.knocked && !o.paralysed)) {
    for (const [id, h] of Object.entries(dec)) {
      if (dec[g.id]) break;
      const e = G.models[id]; if (e.side === g.side || edge(e, g) > 6) continue;
      if (phase !== 'fight' && engaged(g) && (h === 'Heroic Move' || h === 'Heroic March')) continue;
      if (phase === 'fight' && !G.fights.some(f => f[g.side].includes(g.id) || f.sup[g.side].includes(g.id))) continue;
      const r = d6(), ok = r >= flag(g, 'masterBattle');
      groups.push({ label: `Master of Battle: ${nm(g)} answers ${nm(e)}'s ${h} (${flag(g, 'masterBattle')}+)`, side: g.side, dice: [r], ok, res: ok ? 'free' : 'not free' });
      const canPay = canDeclare(g, h, phase);
      if (!ok && !canPay) continue;
      let go;
      if (isAI(g.side)) go = ok ? true : (window.AI && AI.masterOfBattle ? AI.masterOfBattle(g, h, phase) : false);
      else go = (await ask(`<h3>Master of Battle</h3><p>${esc(nm(e))} declares a ${h} within 6″ of ${esc(nm(g).split(',')[0])}. ${ok ? `He rolled ${r}: he may declare a ${h} too, <b>for free</b>.` : `He rolled ${r}: he may still declare a ${h} for a Might point.`}</p><div class="btnrow"><button class="seal" data-v="y">Declare ${h}</button><button data-v="n">No</button></div>`, g.side)).v === 'y';
      if (!go) continue;
      dec[g.id] = h;
      if (ok) { free.add(g.id); log(`Master of Battle: ${nm(g)} answers with a ${h} of his own, for free.`, g.side); }
    }
  }
  return free;
}
/* Sap Fortitude: an enemy Hero within 6" of the Dwimmerlaik using it must pass an Intelligence Test or its Heroic Action is cancelled */
/* Imposing Presence (the Mûmak War Leader on his Royal War Mûmak): the first enemy Heroic Move each turn within 12" of the Mûmak
   is cancelled on a 4+, and its Might point is lost */
function imposingPresence(dec) {
  const groups = [];
  for (const [id, h] of Object.entries(dec)) {
    if (h !== 'Heroic Move') continue;
    const m = G.models[id], wl = alive(other(m.side)).find(o => flag(o, 'imposing') && o.on != null && G.models[o.on] && G.models[o.on].alive);
    if (!wl || G.sides[wl.side].imposed === G.turn) continue;
    const b = G.models[wl.on]; if (edge(b, m) > 12) continue;
    G.sides[wl.side].imposed = G.turn;
    const r = d6(), ok = r >= 4; groups.push({ label: `Imposing Presence: ${nm(m)}'s Heroic Move (4+ cancels)`, side: wl.side, dice: [r], ok, res: ok ? 'cancelled' : 'goes ahead' });
    if (ok) { delete dec[id]; log(`Imposing Presence: ${nm(m)}'s Heroic Move is cancelled by ${nm(wl)}, and the Might is lost.`, wl.side); }
  }
  if (groups.length) tray('Imposing Presence', groups);
}
/* The Lord of Blades (Amdûr): when an enemy Hero in a fight with him declares a Heroic Strike, he declares one for free
   (one already declared is changed to it; the Might spent on it is lost) */
function lordOfBlades(dec, phase) {
  if (phase !== 'fight') return;
  for (const a of alive().filter(o => flag(o, 'lordBlades'))) {
    if (dec[a.id] === 'Heroic Strike') continue;
    const foe = Object.entries(dec).find(([id, h]) => h === 'Heroic Strike' && G.models[id].side !== a.side && touching(G.models[id], a));
    if (!foe) continue;
    dec[a.id] = 'Heroic Strike'; log(`The Lord of Blades: ${nm(G.models[foe[0]])} declares a Heroic Strike, so ${nm(a)} declares one for free.`, a.side);
  }
}
async function sapFortitude(dec) {
  const groups = [];
  for (const [id, h] of Object.entries(dec)) {
    const m = G.models[id], dw = alive(other(m.side)).find(d => d.fx.sap && edge(d, m) <= 6); if (!dw) continue;
    if (!intTest(m, groups)) { delete dec[id]; log(`Sap Fortitude: ${nm(m)}'s ${h} is cancelled by ${nm(dw)}, and the Might is lost.`, dw.side); }
  }
  if (groups.length) tray('Sap Fortitude', groups);
}
/* the Will abilities of the named Ringwraiths: 1 Will each, at the start of the Move Phase or the Fight Phase, until the End Phase
   (never their last Will point: at 0 Will a Ringwraith is banished) */
const WRAITH_WILL = {
  move: [
    ['arcanaLeech', 'arcana', 'Arcana Leech', 'Until the End Phase he regains a Will point every time another model successfully casts a power within 6″.'],
    ['pall', 'pall', 'Pall of Darkness', 'Until the End Phase, shots at him or at any model within 6″ of him only hit on a 6.'],
    ['sapFort', 'sap', 'Sap Fortitude', 'Until the End Phase, an enemy Hero within 6″ declaring a Heroic Action must pass an Intelligence Test or it is cancelled and the Might lost.'],
    ['miasma', 'miasma', 'Miasmatic Presence', 'Until the End Phase, Warriors of both sides within 6″ get no Stand Fast! and take no part in Heroic Actions.'],
    ['poisonMaster', 'poisons', 'Master of Poisons', 'Until the End Phase, friendly models with Poisoned Attacks within 6″ re-roll all failed To Wound rolls with them.']],
  fight: [
    ['mimicry', 'mimic', 'Combat Mimicry', 'Choose an enemy he is fighting: until the End Phase he may use its Fight, Attacks and Strength.'],
    ['essenceLeech', 'essence', 'Essence Leech', 'Until the End Phase he gains +1 Fight, Strength or Attacks.'],
    ['ruleFear', 'ruleFear', 'Rule Through Fear', 'Until the End Phase, friendly Warriors treat him as a banner with a range of 6″.']]
};
const wraithUseful = (m, k) => {
  const foes = alive(other(m.side)), near = (o, r) => edge(o, m) <= r;
  if (k === 'arcanaLeech') return m.W < (U(m).mwf || [0, 0])[1] && alive().some(o => o !== m && U(o).powers && near(o, 12));
  if (k === 'pall') return foes.some(o => o.gear.missile && !engaged(o));
  if (k === 'sapFort') return foes.some(o => isHero(o) && might(o) > 0 && near(o, 14));
  if (k === 'miasma') return foes.some(o => !isHero(o) && near(o, 14)) && foes.some(o => isHero(o) && near(o, 18));
  if (k === 'poisonMaster') return alive(m.side).some(o => flag(o, 'poisoned') && near(o, 6));
  if (k === 'mimicry') return foes.some(o => touching(o, m) && (S(o).f > S(m).f || S(o).a > S(m).a || S(o).s > S(m).s));
  if (k === 'essenceLeech') return engaged(m);
  if (k === 'ruleFear') return alive(m.side).some(o => !isHero(o) && near(o, 6) && engaged(o));
  return false;
};
async function wraithWills(phase) {
  for (const m of alive().filter(o => flag(o, 'willOfEvil'))) for (const [k, fx, naam, txt] of WRAITH_WILL[phase]) {
    if (!flag(m, k) || m.fx[fx] || m.fx.transfix || m.paralysed || will(m) < 2 || !wraithUseful(m, k)) continue;
    let ch = null;
    if (isAI(m.side)) ch = window.AI && AI.wraithWill ? AI.wraithWill(m, k) : null;
    else {
      let extra = '';
      if (k === 'mimicry') extra = `<div class="btnrow col">${alive(other(m.side)).filter(o => touching(o, m)).map(o => `<button data-v="${o.id}">${esc(nm(o))} · F${S(o).f} A${S(o).a} S${S(o).s}</button>`).join('')}<button class="seal" data-v="n">Not now</button></div>`;
      else if (k === 'essenceLeech') extra = `<div class="btnrow"><button data-v="f">+1 Fight</button><button data-v="s">+1 Strength</button><button data-v="a">+1 Attack</button><button class="seal" data-v="n">Not now</button></div>`;
      else extra = `<div class="btnrow"><button class="seal" data-v="y">Spend a Will point</button><button data-v="n">Not now</button></div>`;
      const r = await ask(`<h3>${esc(nm(m))}: ${naam}</h3><p>${txt}</p><p class="muted">Costs 1 Will point (${will(m)} left).</p>${extra}`, m.side);
      ch = r.v === 'n' ? null : r.v;
    }
    if (!ch) continue;
    spendWill(m, 1);
    if (k === 'mimicry') { const o = G.models[+ch]; if (!o || !o.alive) continue; const st = S(o); m.fx.mimic = { f: st.f, a: st.a, s: st.s, of: o.id }; log(`Combat Mimicry: ${nm(m)} mirrors ${nm(o)} (Fight ${st.f}, Attacks ${st.a}, Strength ${st.s}).`, m.side); }
    else if (k === 'essenceLeech') { m.fx.essence = ch; log(`Essence Leech: ${nm(m)} gains +1 ${{ f: 'Fight', s: 'Strength', a: 'Attack' }[ch]} until the End Phase.`, m.side); }
    else { m.fx[fx] = 1; log(`${naam}: ${nm(m)} spends a Will point.`, m.side); }
    G.ver++;
  }
}
/* Seeping Decay (the Tainted): at the start of the Fight Phase, a natural 6 wounds each non-Spirit model in base contact with him */
async function seepingDecay() {
  for (const t of alive().filter(o => flag(o, 'seeping'))) {
    const near = alive().filter(o => o !== t && !kwHas(o, 'Spirit') && touching(o, t)); if (!near.length) continue;
    const groups = [];
    for (const o of near) {
      const parts = isCav(o) ? ['rider', 'mount'] : ['rider'];
      for (const part of parts) {
        if (!o.alive || (part === 'mount' && !isCav(o))) continue;
        const r = d6(); groups.push({ label: `Seeping Decay: ${part === 'mount' ? MOUNTS[o.mount.key].naam : nm(o)}`, side: t.side, dice: [r], ok: r === 6, res: r === 6 ? 'a Wound' : 'untouched' });
        if (r === 6) await wound(o, part, t, groups);
      }
    }
    tray('Seeping Decay', groups); G.ver++;
  }
}
/* The time of the Orc has come (Gothmog): once per game, at the start of a Fight Phase */
async function timeOfTheOrc() {
  for (const g of alive().filter(o => flag(o, 'timeOfOrc'))) {
    const sd = G.sides[g.side]; if (sd.orcTimeUsed || g.fx.transfix || g.paralysed) continue;
    const orcs = alive(g.side).filter(o => kwHas(o, 'Mordor Orc') && edge(o, g) <= 12 && G.fights.some(f => f[g.side].includes(o.id) || f.sup[g.side].includes(o.id)));
    if (!orcs.length) continue;
    let go;
    if (isAI(g.side)) go = window.AI && AI.orcTime ? AI.orcTime(g, orcs) : orcs.length >= 4;
    else go = (await ask(`<h3>The time of the Orc has come</h3><p>Once per game: until the end of the turn, friendly Mordor Orcs within 12″ of ${esc(nm(g).split(',')[0])} re-roll failed To Wound rolls in their Strikes. ${orcs.length} of them ${orcs.length > 1 ? 'are' : 'is'} fighting now.</p><div class="btnrow"><button class="seal" data-v="y">Declare it</button><button data-v="n">Not yet</button></div>`, g.side)).v === 'y';
    if (!go) continue;
    sd.orcTimeUsed = 1; sd.orcTime = G.turn; log('“The time of the Orc has come!” Mordor Orcs near Gothmog re-roll failed To Wound rolls this turn.', g.side); G.ver++;
  }
}
/* She is always hungry (Shelob): at the start of her Activation, not Engaged, she may eat a friend within 1" to re-roll one Duel dice this turn */
async function shelobHungry(m) {
  if (engaged(m) || m.fx.hungry) return;
  const food = alive(m.side).filter(o => o !== m && edge(o, m) <= 1); if (!food.length) return;
  let v = null;
  if (isAI(m.side)) v = window.AI && AI.shelobFeed ? AI.shelobFeed(m, food) : null;
  else { const q = await ask(`<h3>She is always hungry</h3><p>Shelob may kill a friendly model within 1″. If she does, until the end of the turn she may re-roll a single dice in any Duel Roll.</p><div class="btnrow col">${whoBtns(food)}<button class="seal" data-v="n">Let it live</button></div>`, m.side); v = q.v === 'n' ? null : G.models[+q.v] || null; }
  if (!v || !v.alive) return;
  kill(v, 'is devoured by Shelob'); m.fx.hungry = 1; G.ver++;
}
/* Adaptive Fighter (Gorbag): having won, he backs one enemy of the Combat away in the direction he chooses before the others Back Away */
function adaptiveSpot(l, g) {
  const mates = alive(g.side).filter(o => o !== g);
  let best = null;
  for (let k = 0; k < 36; k++) {
    const a = k * Math.PI / 18, x = l.x + Math.sin(a) * BACK, z = l.z + Math.cos(a) * BACK;
    if (!clearOfFoes(l, x, z) || !backLineOk(l, l.x, l.z, x, z) || inTheWay(l, l.x, l.z, x, z, l.r, null).length) continue;
    // where he is most surrounded by Gorbag's side and furthest from his own friends
    const v = mates.filter(o => Math.hypot(o.x - x, o.z - z) - o.r - l.r <= 2).length * 2 - alive(l.side).filter(o => o !== l && Math.hypot(o.x - x, o.z - z) <= 3).length;
    if (!best || v > best.v) best = { x, z, mw: [], v };
  }
  return best;
}
/* Horn of the Hammerhand (Erkenbrand): once per game at the start of a Move Phase; until the End Phase enemies within 24" have -1 on Courage Tests */
async function hammerhandHorn() {
  for (const e of alive().filter(m => flag(m, 'hammerhand') && !m.hornBlown && !m.fx.transfix && !m.paralysed && !hiddenM(m))) {
    const foe = other(e.side), near = alive(foe).filter(o => edge(o, e) <= 24).length; if (!near) continue;
    const go = isAI(e.side) ? !!G.sides[foe].broken && near >= 3
      : (await ask(`<h3>Horn of the Hammerhand</h3><p>Once per game: until the End Phase, enemies within 24″ of ${esc(nm(e))} suffer -1 on Courage Tests (${near} now in range). Blow it this turn?</p><div class="btnrow"><button data-v="y">Blow the Horn</button><button class="seal" data-v="n">Not now</button></div>`, e.side)).v === 'y';
    if (go) { e.hornBlown = G.turn; log(`${nm(e)} blows the Horn of the Hammerhand: enemies within 24″ have -1 on Courage Tests this turn.`, e.side); }
  }
}
/* "The horn of Helm Hammerhand shall sound in the deep; one last time" (Ride Out): once per game at the start of a Move Phase; friendly Cavalry cause Terror until the end of the turn */
async function deepHorn() {
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s]; if (sd.key !== 'RO' || sd.deepHorn) continue;
    const cav = alive(s).filter(m => isCav(m) && !hiddenM(m)), near = cav.filter(m => alive(other(s)).some(o => edge(o, m) <= 10)).length; if (!cav.length) continue;
    const go = isAI(s) ? near * 2 >= cav.length
      : (await ask(`<h3>The horn of Helm Hammerhand</h3><p>Once per game: until the end of the turn friendly Cavalry (${cav.length} model${cav.length > 1 ? 's' : ''}) cause Terror. Sound it this turn?</p><div class="btnrow"><button data-v="y">Sound the horn</button><button class="seal" data-v="n">Not now</button></div>`, s)).v === 'y';
    if (go) { sd.deepHorn = G.turn; G.ver++; log('The horn of Helm Hammerhand sounds in the deep, one last time: friendly Cavalry cause Terror this turn.', s); }
  }
}
/* "Death!" (Riders of Théoden): once per game at the start of a Fight Phase, an Active ability of Théoden: each friendly Rohan Hero within 12" of him may
   declare a free Heroic Combat or Heroic Strike (if he has it) this phase */
async function deathCry() {
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s], t = alive(s).find(m => m.uid === 'theoden' && !hiddenM(m)); if (sd.key !== 'RT' || sd.death || !t || t.fx.transfix || t.paralysed) continue;
    const hs = alive(s).filter(m => isHero(m) && kwHas(m, 'Rohan') && !hiddenM(m) && (m === t || edge(m, t) <= 12) && G.fights.some(f => f[s].includes(m.id) || f.sup[s].includes(m.id))); if (!hs.length) continue;
    const go = isAI(s) ? hs.length >= Math.min(3, alive(s).filter(isHero).length)
      : (await ask(`<h3>“Death!”</h3><p>Once per game: each friendly Rohan Hero within 12″ of Théoden may declare a free Heroic Combat or Heroic Strike this phase (now fighting: ${esc(hs.map(m => nm(m).split(',')[0]).join(', '))}). Use it now?</p><div class="btnrow"><button data-v="y">Death!</button><button class="seal" data-v="n">Not now</button></div>`, s)).v === 'y';
    if (!go) continue;
    sd.death = G.turn; for (const m of hs) m.st.death = 1;
    log('“Death!”: Théoden lets the Heroes of Rohan declare a free Heroic Combat or Heroic Strike.', s);
  }
}
/* Look to the Sun (Riders of Éomer): once per game, when his side starts to Activate in the Move Phase, while Gandalf is alive. Until the end of the
   turn enemies in or Supporting a Combat with friendly Cavalry that Charged this turn have -1 to their Duel Rolls (sunInEyes, in openCombat) */
async function lookToTheSun(side) {
  await chargeOfEorl(side);
  const sd = G.sides[side], gandalf = alive(side).find(m => m.uid === 'gandalf_white' && !hiddenM(m));
  if (sd.key !== 'RE' || sd.sun || !gandalf) return;
  const riders = alive(side).filter(m => isCav(m) && !hiddenM(m)), ready = riders.filter(m => !engaged(m) && alive(other(side)).some(o => edge(o, m) <= S(m).mv));
  const go = isAI(side) ? ready.length >= Math.min(4, Math.ceil(riders.length / 2)) && ready.length > 0
    : (await ask(`<h3>Look to the Sun</h3><p>Once per game: until the end of the turn, enemies in Combat with your Cavalry that Charges this turn suffer -1 to their Duel Rolls (${ready.length} rider${ready.length === 1 ? '' : 's'} within reach of an enemy now). Use it this turn?</p><div class="btnrow"><button data-v="y">Look to the Sun</button><button class="seal" data-v="n">Not now</button></div>`, side)).v === 'y';
  if (go) { sd.sun = G.turn; log('Look to the Sun: until the end of the turn, enemies facing Cavalry that Charged have -1 to their Duel Rolls.', side); }
}
/* The Charge of Eorl (Fields of Celebrant): once per game at the same moment, while Eorl is alive and mounted. Until the end of the turn his Cavalry must
   Charge when they Move, if able (forcedCharges), and re-roll failed To Wound rolls in Strikes if they Charged (woundRoll) */
async function chargeOfEorl(side) {
  const sd = G.sides[side], eorl = alive(side).find(m => m.uid === 'eorl' && !hiddenM(m) && isCav(m));
  if (sd.key !== 'FC' || sd.eorl || !eorl) return;
  const riders = alive(side).filter(m => isCav(m) && !hiddenM(m)), ready = riders.filter(m => !engaged(m) && alive(other(side)).some(o => edge(o, m) <= S(m).mv));
  const go = isAI(side) ? ready.length >= Math.min(4, Math.ceil(riders.length / 2)) && ready.length > 0
    : (await ask(`<h3>The Charge of Eorl</h3><p>Once per game: until the end of the turn your Cavalry must Charge when they Move, if able, and re-roll failed To Wound rolls in Strikes if they Charged (${ready.length} rider${ready.length === 1 ? '' : 's'} within reach of an enemy now). Use it this turn?</p><div class="btnrow"><button data-v="y">The Charge of Eorl</button><button class="seal" data-v="n">Not now</button></div>`, side)).v === 'y';
  if (go) { sd.eorl = G.turn; log('The Charge of Eorl: until the end of the turn his Cavalry must Charge if able, and re-roll failed To Wound rolls if they Charged.', side); }
}
const sunInEyes = (m, foes) => { const o = other(m.side); return G.sides[o].sun === G.turn && foes.some(c => isCav(c) && c.st.charged) ? 1 : 0; };
/* Piercing Cry (The Eagles): once per game at the start of a Move Phase, while Gwaihir lives. Enemies within 6" of him then cannot Charge this turn */
const cried = m => m.noCharge === G.turn;
async function piercingCry() {
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s], g = alive(s).find(m => m.uid === 'gwaihir' && !hiddenM(m)); if (sd.key !== 'EG' || sd.cry || !g) continue;
    const near = alive(other(s)).filter(o => !hiddenM(o) && !o.engine && !engaged(o) && edge(o, g) <= 6); if (!near.length) continue;
    const go = isAI(s) ? near.reduce((a, o) => a + (U(o).hero ? 60 : U(o).pts), 0) >= 60
      : (await ask(`<h3>Piercing Cry</h3><p>Once per game: enemies within 6″ of ${esc(nm(g))} cannot Charge this turn (${near.length} free enem${near.length === 1 ? 'y' : 'ies'} now in range). Use it this turn?</p><div class="btnrow"><button data-v="y">Piercing Cry</button><button class="seal" data-v="n">Not now</button></div>`, s)).v === 'y';
    if (!go) continue;
    sd.cry = G.turn; for (const o of alive(other(s))) if (!hiddenM(o) && edge(o, g) <= 6) o.noCharge = G.turn;
    log(`Piercing Cry: enemies within 6″ of ${nm(g)} cannot Charge this turn.`, s);
  }
}
async function invokeBruinen() {
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s];
    if (sd.key !== 'RIV' || sd.bruinen || !sd.broken || !alive(s).some(m => m.uid === 'elrond' || m.uid === 'arwen')) continue;
    const spots = bruinenSpots(s); if (!spots.length) continue;
    let pick = null;
    if (isAI(s)) pick = window.AI && AI.bruinen ? AI.bruinen(s, spots) : spots[0];
    else {
      const top = [], used = new Set();
      for (const p of spots) { const k = p.hit.slice().sort().join(','); if (used.has(k)) continue; used.add(k); top.push(p); if (top.length === 4) break; }
      const r = await ask(`<h3>Invoke the Bruinen</h3><p>Your army is Broken. Once per game the river can rise: every enemy within 3″ of the marker rolls a D6 and on its Strength or more, or a 6, suffers a Strength 4 hit and is knocked Prone.</p>
        <div class="btnrow">${top.map((p, i) => `<button ${i ? '' : 'class="seal"'} data-v="${i}">Near ${esc(nm(G.models[p.hit[0]]))}: ${p.hit.length} enem${p.hit.length === 1 ? 'y' : 'ies'}</button>`).join('')}<button data-v="n">Not now</button></div>`, s);
      if (r.v !== 'n') pick = top[+r.v];
    }
    if (!pick) continue;
    sd.bruinen = G.turn;
    const by = G.models[pick.by], groups = [];
    log(`Invoke the Bruinen: ${nm(by)} calls the river, and the flood rises around ${pick.hit.length} enem${pick.hit.length === 1 ? 'y' : 'ies'}.`, s);
    for (const id of pick.hit) {
      const o = G.models[id]; if (!o.alive) continue;
      const r = d6(), str = bruinenStr(o), ok = r === 6 || r >= str;
      groups.push({ label: `Bruinen: ${nm(o)} (S${str})`, side: s, dice: [r], ok, res: ok ? 'swept' : 'withstands' });
      if (!ok) continue;
      await woundRoll({ src: by, str: 4, tgt: o, groups, label: `Bruinen S4 → ${nm(o)}`, noMight: 1 });
      if (!o.alive) continue;
      knockDown(o); await flushThrown(groups);   // Thrown Rider roll, rider Knocked Flying on a 1
    }
    tray('Invoke the Bruinen', groups); G.ver++; refresh();
  }
}
/* Ursine Fury (The Beornings): before Heroic Actions, a D6 per friendly Bear model; any natural 6 makes charging Terror models harder this turn */
async function ursineFury() {
  for (const s of ['good', 'evil']) {
    if (G.sides[s].key !== 'BE') continue;
    const bears = alive(s).filter(m => kwHas(m, 'Bear')); if (!bears.length) continue;
    const dice = bears.map(() => d6()), ok = dice.includes(6);
    tray('Ursine Fury', [{ label: `Ursine Fury: ${bears.map(b => nm(b)).join(', ')}`, side: s, dice, ok, res: ok ? 'a 6: -1 to charge Terror' : 'no 6' }]);
    if (ok) { G.sides[s].ursine = G.turn; log('Ursine Fury: this turn enemy models suffer -1 on Courage Tests to charge a model with Terror.', s); }
  }
}
async function startMovePhase() {
  G.phase = 'move'; G.mv = { sub: 'normal', queue: [], hero: null }; G.active = G.priority; refresh();
  for (const e of alive().filter(m => m.engine)) e.st.pushers = alive(e.side).filter(o => o !== e && !o.engine && o.on == null && baseTouch(o, e)).map(o => o.id);
  await ursineFury();
  await drumsInTheDeep();
  await invokeBruinen();
  await hammerhandHorn(); await deepHorn();
  await piercingCry();
  await kardushRites();
  await temptationOfSauron();
  await wraithWills('move');
  const dec = await declareHeroics('move'); G.dec = dec;
  for (const [id, h] of Object.entries(dec)) { const m = G.models[id];
    if (h === 'Heroic Resolve') m.fx.hresolve = 1; if (h === 'Heroic Channelling') m.fx.hchannel = 1; if (h === 'Heroic March') m.fx.hmarch = 1; }
  const movers = Object.entries(dec).filter(([, h]) => h === 'Heroic Move').map(([id]) => +id);
  const queue = await heroicOrder(movers, 'Heroic Move');
  G.mv = { sub: queue.length ? 'heroic' : 'normal', queue, hero: null };
  if (queue.length) nextHeroicMover(); else { G.active = G.priority; G.cur = null; await lookToTheSun(G.active); await stampedes(G.active); await aiEngines(G.active); }
  refresh();
}
/* Heroic Actions of the same kind on both sides: the player with Priority rolls, 1-3 Evil goes first, 4+ Good, and they alternate */
async function heroicOrder(ids, what) {
  const lists = { good: ids.filter(i => G.models[i].side === 'good'), evil: ids.filter(i => G.models[i].side === 'evil') }, queue = [];
  let s = lists.good.length ? 'good' : 'evil';
  if (lists.good.length && lists.evil.length) { const r = d6(); s = r >= 4 ? 'good' : 'evil'; tray(`${what} – who goes first?`, [{ label: `${SIDE[G.priority].naam} rolls`, side: G.priority, dice: [r], ok: true, res: SIDE[s].naam + ' first' }]); }
  while (lists.good.length || lists.evil.length) {
    if (lists[s].length) {
      // Rules Manual (Heroic Actions): two Heroes of one side are resolved in the order their controlling player chooses; the NPC keeps its own order
      let pick = lists[s][0];
      if (lists[s].length > 1 && !isAI(s) && window.WT_TEST_ORDER !== 'auto') {
        const r = await ask(`<h3>Who goes first?</h3><p>${esc(SIDE[s].naam)} – ${esc(what)}: two Heroes act. Pick the one that goes first.</p><div class="choice">${lists[s].map(i => `<button data-v="${i}">${esc(nm(G.models[i]))}</button>`).join('')}</div>`, s);
        if (lists[s].includes(+r.v)) pick = +r.v;
      }
      lists[s].splice(lists[s].indexOf(pick), 1); queue.push(pick);
    }
    s = other(s);
  }
  return queue;
}
function nextHeroicMover() {
  const id = G.mv.queue.shift(), h = G.models[id];
  if (!h || !h.alive || engaged(h) || h.fx.transfix) { log(`The Heroic Move of ${h ? nm(h) : 'a Hero'} is lost.`); if (G.mv.queue.length) return nextHeroicMover(); G.mv.sub = 'normal'; G.active = G.priority; G.cur = null; return; }
  G.mv.hero = id; G.active = h.side;
  if (h.on != null) { const b = G.models[h.on]; if (b && b.alive) b.st.withMe = h.id; }
  if (!isAI(h.side)) setSelFor(h.side, h.on != null ? h.on : id);
  log(`${nm(h)} acts first thanks to a Heroic Move.`, h.side);
  if (!isAI(G.priority) || !isAI(h.side)) flash(`Heroic Move: ${nm(h)} acts before the side with Priority.`);
}
/* a Hero’s optional shout (With Me!, At the Double!): the NPC always shouts; the test suite shouts unless it asks for the prompt */
async function shoutOK(m, phrase, what) {
  if (isAI(m.side) || window.WT_TEST_SHOUT === 'auto') return true;
  const r = await ask(`<h3>Shout “${esc(phrase)}”?</h3><p>${esc(nm(m))} may shout <b>${esc(phrase)}</b> as he Activates. Every friend within 6″ is then affected: each one must finish its ${what} within 6″ of him, or forgo its Activation.</p>
    <div class="btnrow"><button class="seal" data-v="y">Shout ${esc(phrase)}</button><button data-v="n">Keep quiet</button></div>`, m.side);
  return r.v === 'y';
}
/* Light of Eärendil (Gifts of Galadriel): at the start of his Activation Frodo rolls a D6; on a 3+ he counts as having cast Blinding Light */
function lightOfEarendil(m) {
  m.st.light = 1;
  const r = d6(), ok = r >= 3; tray('Light of Eärendil', [{ label: nm(m), side: m.side, dice: [r], ok, res: ok ? 'Blinding Light' : 'no light' }]);
  if (ok) G.powers.push({ caster: m.id, key: 'blinding', dur: 't' });
  log(`${nm(m)} holds up the Light of Eärendil and rolls ${r}: ${ok ? 'enemy shots at models within 6″ of him only hit on a 6 this turn' : 'nothing happens'}.`, m.side);
}
/* War Horn: once per game its bearer, in range of a friendly Hero's Stand Fast (or that Hero himself), makes that Stand Fast reach 3″ further.
   Asked when the first model that needs those 3″ is about to take its Courage Test. */
async function blowHorn(m, calls) {
  for (const s of calls) {
    const h = G.models[s.id], b = s.horned ? null : alive(m.side).find(o => o.gear.horn && !o.hornUsed && !o.fx.transfix && !o.st.compelled && (o === h || edge(o, h) <= s.r));
    if (!b) continue;
    if (!isAI(m.side) && window.WT_TEST_SHOUT !== 'auto') {
      const r = await ask(`<h3>Sound the War Horn?</h3><p>Once per game ${esc(nm(b))} may make the Stand Fast! of ${esc(nm(h))} reach 3″ further, to ${s.r + 3}″ this turn. ${esc(nm(m))} would then be in range and needs no Courage Test.</p>
    <div class="btnrow"><button class="seal" data-v="y">Sound the horn</button><button data-v="n">Take the Courage Test</button></div>`, m.side);
      if (r.v !== 'y') return null;
    }
    b.hornUsed = 1; s.horned = 1; s.r += 3; log(`${nm(b)} sounds the War Horn: the Stand Fast! of ${nm(h)} reaches ${s.r}″ this turn.`, m.side);
    return s;
  }
  return null;
}
/* Mindless Killers (Corsair Reaver): Activating more than 6″ from every friendly Corsair Bo'sun takes an Intelligence Test. Failed: he
   strikes a friend within 1″ (a Strength 3 hit) and must then Charge if he can; with no friend that near his Activation ends. For the
   rest of the turn he re-rolls failed To Wound rolls and has +1 To Wound with Strikes (m.st.mindless). */
const mindlessTest = m => !!flag(m, 'mindless') && !engaged(m) && !alive(m.side).some(o => o.uid === 'corsair_bosun' && edge(o, m) <= 6);
const mindlessHeld = m => { const t = m.st.mindless && !isAI(m.side) && berserkTarget(m); if (t) flash(`Mindless Killers: ${nm(m)} can charge an enemy, so he must.`); return !!t; };
async function mindlessKillers(m, charging) {
  const groups = [], ok = intTest(m, groups); tray('Mindless Killers', groups);
  if (ok) return true;
  m.st.mindless = 1; undo = [];
  const near = alive(m.side).filter(o => o !== m && !o.engine && o.on == null && edge(o, m) <= 1);
  if (!near.length) { m.st.act = 2; G.cur = null; log(`Mindless Killers: ${nm(m)} has no friend within 1″ and his Activation ends.`, m.side); refresh(); return false; }
  const t = near.length === 1 ? near[0] : isAI(m.side) ? near.sort((a, b) => (U(a).pts || 0) - (U(b).pts || 0))[0] : await pickModel(m.side, 'Mindless Killers', `${esc(nm(m))} fails his Intelligence Test. Choose the friend within 1″ who suffers a Strength 3 hit.`, near, false);
  log(`Mindless Killers: ${nm(m)} turns on ${nm(t)}.`, m.side);
  await woundRoll({ src: m, str: 3, tgt: t, part: isCav(t) ? easier(3, t) : 'rider', noMight: 1, groups, label: `Mindless Killers S3 → ${nm(t)}` });
  tray('Mindless Killers', groups); G.ver++;
  return charging || !mindlessHeld(m);
}
async function beginActivation(m, charging) {
  await flushThrown();
  if (G.cur === m.id) return charging || !mindlessHeld(m);
  if (G.cur != null) { if (mindlessHeld(G.models[G.cur])) return false; finishActivation(G.models[G.cur]); }
  if (m.st.act === 2) { flash(`${nm(m)} has already activated.`); return false; }
  const groups = [];
  if ((flag(m, 'meatMenu') || flag(m, 'headTaker')) && !m.st.uglukAsked) { m.st.uglukAsked = 1; await uglukStart(m); if (!m.alive) return false; }
  if (flag(m, 'hungry') && !m.st.hungryAsked) { m.st.hungryAsked = 1; await shelobHungry(m); }
  if (G.sides[m.side].broken && (!engaged(m) || standFastOnly(m)) && !flag(m, 'warBeast') && m.on == null) {
    let pass = false; const sd = G.sides[m.side];
    if (m.st.headTaker) { groups.push({ label: `Head Taker ${nm(m)}`, side: m.side, dice: [], ok: true, res: 'passes' }); pass = true; }
    else if (m.fx.hresolve) pass = await courage(m, 'broken', groups, { resolve: 1 });
    else if (m.general && m.tier === 'legend' && !sd.lastStand) { sd.lastStand = 1; groups.push({ label: `Last Stand ${nm(m)}`, side: m.side, dice: [], ok: true, res: 'stands firm' }); pass = true; }
    else {
      const holds = extra => s => { const h = G.models[s.id]; return h.alive && (!s.pend || G.cur !== s.pend) && h !== m && heroicFor(h, m) && (edge(h, m) <= s.r + extra || flag(m, 'vanguard')) && (!isHero(m) || s.heroes === true || (s.heroes && kwHas(m, s.heroes))) && (!s.windlord || flag(m, 'eagle') || flag(m, 'wizard')) && canSee(m, h); };
      let sf = miasma(m) ? null : G.standFast.find(holds(0));
      if (!sf && !miasma(m)) sf = await blowHorn(m, G.standFast.filter(holds(3)));
      if (sf) { groups.push({ label: `Stand Fast from ${nm(G.models[sf.id])}`, side: m.side, dice: [], ok: true, res: 'stays' }); pass = true; }
      else pass = await courage(m, 'broken', groups);
    }
    tray('Broken army', groups, true);
    if (!pass) { m.st.act = 2; kill(m, 'flees the battle'); refresh(); return false; }
    if (isHero(m) && !m.ringOn && !flag(m, 'onlyAPony')) { G.standFast.push({ id: m.id, pend: m.id, r: flag(m, 'curunir') || m.st.headTaker ? 12 : flag(m, 'standFast') || 6, heroes: flag(m, 'curunir') || m.st.headTaker ? true : flag(m, 'standFastKw') || false, windlord: !!flag(m, 'windlord') }); log(`${nm(m)} calls: Stand Fast!${m.st.headTaker ? ' (12″, Heroes and Warriors alike)' : ''}`, m.side); }
  }
  // Heroic Resolve (Rules Manual, Heroic Resolve section): an Engaged Hero of a Broken army may Activate only to call Stand Fast; nothing else
  if (G.sides[m.side].broken && isHero(m) && engaged(m)) { m.st.act = 2; if (G.cur === m.id) G.cur = null; log(`${nm(m)} calls Stand Fast from combat (Heroic Resolve).`, m.side); refresh(); return false; }
  m.st.act = 1; G.cur = m.id;
  if (mindlessTest(m) && !await mindlessKillers(m, charging)) return false;
  if (gifted(m, 'frodo') && !m.st.light) lightOfEarendil(m);
  if (m.ringOn && !m.st.ringWill) { m.st.ringWill = 1; if (!await sauronsWill(m)) return false; }
  if (G.mv.sub === 'heroic' && G.mv.hero === m.id) {
    // “With Me!” is optional (Rules Manual, Heroic Move section): it binds the friends around him, so the player chooses
    if (await shoutOK(m, 'With Me!', 'Move')) {
      for (const o of alive(m.side)) if (!m.ringOn && o !== m && heroReach(m, o) <= 6 && (!engaged(o) || flag(o, 'warBeast')) && !o.st.act && heroicFor(m, o) && (!flag(m, 'windlord') || flag(o, 'eagle') || flag(o, 'wizard'))) o.st.withMe = m.id;
      log(`${nm(m)} calls: With Me!`, m.side);
    } else log(`${nm(m)} keeps quiet: no With Me!`, m.side);
  }
  if ((m.fx.hmarch || (m.gear.drum && !charging && G.mv.sub !== 'heroic')) && !m.st.marched) {
    const drum = !m.fx.hmarch && m.gear.drum, rng = drum ? 12 : 6;
    // “At the Double!” is optional for a Heroic March (Rules Manual, Heroic March section); a war drum always works. The Hero himself never charges this phase either way.
    const shout = drum || await shoutOK(m, 'At the Double!', 'Move');
    m.st.marched = 1; m.st.atDouble = m.id;
    if (shout) for (const o of alive(m.side)) if (!m.ringOn && o !== m && (drum ? edge(o, m) : heroReach(m, o)) <= rng && !engaged(o) && !o.st.act && (drum ? !miasma(o) && !flag(o, 'loneHunter') : heroicFor(m, o)) && (!drum || kwHas(o, flag(m, 'drumKw') || 'Isengard'))) o.st.atDouble = m.id;
    log(drum ? `${nm(m)} beats the war drum: At the Double!` : shout ? `${nm(m)} calls: At the Double!` : `${nm(m)} keeps quiet: no At the Double!`, m.side);
  }
  if (flag(m, 'cunningMind') && ((m.st.atDouble != null && m.st.atDouble !== m.id) || (G.mv.sub === 'heroic' && m.st.withMe != null && G.mv.hero !== m.id))) await cunningMind(m, 'moves with a friend’s Heroic Action');
  return true;
}
/* Cunning Mind (Snaga): gaining from another Hero's Heroic Action gives back a spent Might point on a 5+ */
async function cunningMind(m, why) {
  if (m.st.cunning || !m.alive) return; m.st.cunning = 1;
  const max = (U(m).mwf || [0])[0]; if (m.M >= max) return;
  const r = d6(), ok = r >= 5;
  tray('Cunning Mind', [{ label: `${nm(m)} ${why} (5+)`, side: m.side, dice: [r], ok, res: ok ? 'regains a Might point' : 'nothing' }]);
  if (ok) { m.M++; log(`Cunning Mind: ${nm(m)} regains a Might point.`, m.side); }
}
/* Uglúk at the start of his Activation: "Looks like meat's back on the menu, boys!" and Head Taker */
async function uglukStart(m) {
  const sd = G.sides[m.side], broken = !!sd.broken && !engaged(m) && flag(m, 'headTaker');
  const near = alive(m.side).filter(o => o !== m && !isHero(o) && edge(o, m) <= 2);
  const orcs = flag(m, 'meatMenu') ? near.filter(o => kwHas(o, 'Orc')) : [];
  const anyW = broken ? near : [];
  if (!orcs.length && !anyW.length) return;
  let ch;
  if (isAI(m.side)) ch = window.AI && AI.ugluk ? AI.ugluk(m, orcs, anyW, broken) : null;
  else {
    const r = await ask(`<h3>${esc(nm(m).split(',')[0])} looks around</h3>
      ${orcs.length ? `<p><b>“Looks like meat’s back on the menu, boys!”</b> Slay a friendly Orc Warrior within 2″: friendly Uruk-hai within 6″ become Fearless and gain +1 To Wound until the end of the turn${broken ? ' (and it counts as Head Taker)' : ''}.</p>` : ''}
      ${anyW.length ? `<p><b>Head Taker</b> Your army is Broken. Slay a friendly Warrior within 2″ instead of taking his Courage Test: he passes it, and his Stand Fast! reaches 12″ and holds Heroes and Warriors alike.</p>` : ''}
      <div class="btnrow">${orcs.length ? '<button class="seal" data-v="meat">Meat’s back on the menu</button>' : ''}${anyW.length ? '<button data-v="head">Head Taker</button>' : ''}<button data-v="n">Neither</button></div>`, m.side);
    if (r.v === 'n') return;
    const pool = r.v === 'meat' ? orcs : anyW;
    const v = pool.length === 1 ? pool[0] : G.models[+(await ask(`<h3>Which Warrior?</h3><div class="btnrow col">${whoBtns(pool)}</div>`, m.side)).v];
    ch = { k: r.v, id: v.id };
  }
  if (!ch) return;
  const v = G.models[ch.id]; if (!v || !v.alive) return;
  kill(v, `is slain by ${nm(m).split(',')[0]}`);
  if (ch.k === 'meat') {
    for (const o of alive(m.side)) if (kwHas(o, 'Uruk-hai') && edge(o, m) <= 6) o.fx.meat = 1;
    log('“Looks like meat’s back on the menu, boys!” Friendly Uruk-hai within 6″ are Fearless and gain +1 To Wound until the end of the turn.', m.side);
  }
  if (broken) { m.st.headTaker = 1; log(`Head Taker: ${nm(m)} needs no Courage Test this turn.`, m.side); }
  refresh();
}
/* Leader of the Beornings (Grimbeorn) and Berserk (Beorn the Bear): who may gain from Hero h's Heroic Actions and Stand Fast! */
function heroicFor(h, o) {
  if (h === o) return true;
  // War Beasts: only their own Commander's Heroic Move or March affects them, and his With Me! or At the Double! affects only them
  if (flag(o, 'warBeast')) return o.cmd === h.id;
  if (h.on != null) return o.on === h.on;
  if (flag(o, 'loneHunter')) return false;   // Lone Hunter (Shelob): never benefits from other models' Heroic Actions
  if (miasma(o)) return false;               // Miasmatic Presence: Warriors near the Tainted take no part in Heroic Actions
  if (flag(h, 'spiderKin') && !kwHas(o, 'Spider')) return false;
  if (flag(h, 'berserk') && !kwHas(o, 'Beorning')) return false;
  if (flag(h, 'beorningLeader') && !kwHas(o, 'Beorning') && !kwHas(o, 'Bear')) return false;
  if (flag(o, 'berserk') && !kwHas(h, 'Bear')) return false;
  return true;
}
function finishActivation(m) { if (!m) return; if (isAI(m.side) && m.st.act === 1 && G.phase === 'move') { const o = horseOffers(m)[0]; if (o) takeHorse(m, o); } if (m.st.walked && !m.st.moved) m.st.moved = m.st.walked; if (m.st.act === 1) { m.st.act = 2; G.lastAct = m.id; } if (G.cur === m.id) G.cur = null; secondBreakfast(m); letGoMad(); }
/* Second Breakfast (TTA, Bill the Pony): a friendly Fellowship model that ends its Activation in base contact with Bill may roll a D6; on a 5+ it regains
   one Might, Will or Fate point spent earlier in the battle (the first that is spent, in that order). Only one model may use it each turn. */
function secondBreakfast(m) {
  if (!m || !m.alive || armyOf(m) !== 'FP' || m.uid === 'bill' || G.sbTurn === G.turn) return;
  const b = alive(m.side).find(o => o.uid === 'bill' && touching(o, m)); if (!b) return;
  G.sbTurn = G.turn;
  const r = d6(), base = UNITS[m.uid].mwf || [0, 0, 0];
  if (r < 5) { log(`${nm(m)} has Second Breakfast with Bill the Pony and rolls ${r}: nothing regained.`, m.side); return; }
  const key = m.M < base[0] ? 'M' : m.W < base[1] ? 'W' : m.F < base[2] ? 'F' : null;
  if (!key) { log(`${nm(m)} has Second Breakfast with Bill the Pony and rolls ${r}: nothing to regain.`, m.side); return; }
  m[key]++; log(`${nm(m)} has Second Breakfast with Bill the Pony and regains a point of ${({ M: 'Might', W: 'Will', F: 'Fate' })[key]}.`, m.side);
}

const standFastOnly = m => !!(m.fx.hresolve && G.sides[m.side].broken && isHero(m) && !m.ringOn && !m.st.headTaker && m.st.act !== 2);
function canActivate(m, forAI) {
  if (G.phase !== 'move' || !m.alive || m.side !== G.active || (busy && !forAI)) return 'not their turn';
  if (m.st.act === 2) return 'already activated';
  if (m.mad && !m.lent) return 'the enemy controls him this turn (Broken Mind)';
  if (m.st.after != null && G.models[m.st.after].alive && G.models[m.st.after].st.act !== 2) return `may Activate once ${nm(G.models[m.st.after]).split(',')[0]} has finished`;
  if (m.paralysed) return 'is Paralysed';
  if (m.fx.transfix) return 'is Transfixed';
  if (m.st.knocked) return 'cannot act this turn';
  if (m.on != null && !rappelOK(m)) return 'rides the War Beast: it moves with the Beast';
  if (m.engine) return 'a Siege Engine does not Activate: three models (two for a small one) that touch it at the start of the Move Phase may push it';
  if (engaged(m) && flag(m, 'warBeast')) { const sum = chargedStr(m); if (sum > S(m).s) return `is held fast: the models that charged it have Strength ${sum} together, more than its ${S(m).s}`; }
  else if (engaged(m) && !standFastOnly(m)) {
    // say who holds him: a charge from an enemy Heroic Move comes before the side with Priority moves
    const foes = alive(other(m.side)).filter(o => touching(m, o)), hm = foes.find(o => o.st.hmCharge);
    return hm ? `is locked in combat: ${nm(hm)} charged him with a Heroic Move, which goes before Priority` : `is locked in combat with ${foes.map(nm).join(', ')}`;
  }
  if (m.st.compelled) return 'was moved by Compel';
  if (G.mv && G.mv.sub === 'heroic') { const h = G.mv.hero; if (m.id !== h && m.st.withMe !== h) return 'only the Hero and his With Me group'; if (m.id !== h && G.models[h].on == null && G.models[h].st.act !== 2 && G.cur !== h && !G.models[h].st.moved) return 'the Hero goes first'; }
  return '';
}
const drumBonus = m => !!(m.gear.drum && !m.st.marched && !m.fx.hmarch && m.st.atDouble == null && G.mv && G.mv.sub !== 'heroic');
function moveBudget(m) {
  if (m.st.stunned) return 0;   // Sam's Frying Pan: no Move this turn
  if (G.phase === 'fight' && G.hcMove && G.hcMove.ids.includes(m.id)) return hcMv(m) - (m.st.hcWalked || 0);   // a Heroic Combat or Barge move
  let mv = S(m).mv;
  if (m.st.atDouble != null || m.fx.hmarch || drumBonus(m)) mv += isCav(m) || flag(m, 'fly') ? 5 : 3;
  if (m.st.stood) mv -= Math.ceil(S(m).mv / 2);
  if (carrying(m) && !flag(m, 'burly')) mv = Math.floor(mv / 2);
  return Math.max(0, mv - (m.st.walked || 0));   // what he has already walked: up to a throw, or while still mounted
}
function endTether(m, x, z) {
  if (m.siegeOf != null) { const e = G.models[m.siegeOf]; if (e && e.alive && Math.hypot(x - e.x, z - e.z) - e.r - m.r > 6) return `siege crew must stay within 6″ of the ${nm(e)}`; }
  const hid = m.st.withMe != null && G.mv.sub === 'heroic' ? m.st.withMe : m.st.atDouble != null && m.st.atDouble !== m.id ? m.st.atDouble : null;
  if (hid == null) return '';
  const h = G.models[hid]; if (!h.alive) return '';
  const rr = h.gear.drum && !h.fx.hmarch ? 12 : 6, en = rr === 6 ? enforcerOf(h) : null;
  const far = p => Math.hypot(x - p.x, z - p.z) - p.r - m.r > rr;
  return far(h) && (!en || far(en)) ? `must end within ${rr}″ of ${nm(h)}${en ? ' or his Enforcer' : ''}` : '';
}
/* Rappelling Lines (a War Mûmak upgrade): a model in the Howdah may climb down in its Activation. On a 2+ it is placed in base contact
   with the Mûmak and goes on with its move (it cannot shoot that turn); on a 1 it suffers Falling Damage and its Activation ends. */
const rappelOK = m => { const b = G.models[m.on]; return !!(b && b.alive && b.bup && b.bup.rappel && b.cmd !== m.id && !b.st.stampeded && !m.st.moved); };
async function rappelDown(m, x, z) {
  const b = G.models[m.on], a0 = Math.atan2(x - b.x, z - b.z), drop = seatOf(m)[2];
  let spot = null;
  for (let k = 0; k < 40 && !spot; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .16, d = b.r + m.r + .03, sx = b.x + Math.sin(a) * d, sz = b.z + Math.cos(a) * d; if (!blockedAt(sx, sz, m, 1) && clearOfFoes(m, sx, sz)) spot = [sx, sz]; }
  if (!spot) { flash(`${nm(m)}: there is no room to climb down there.`); return false; }
  const r = d6(), groups = [{ label: `Rappelling Lines: ${nm(m)} (2+)`, side: m.side, dice: [r], ok: r >= 2, res: r >= 2 ? 'climbs down' : 'falls' }];
  m.on = null; m.seat = null; m.x = spot[0]; m.z = spot[1]; m.rot = a0; m.st.rappelled = 1; snap(m); refigure(m);
  if (r === 1) {
    const n = 1 + Math.max(0, Math.floor(drop - m.height));
    log(`${nm(m)} loses his grip on the rope and falls from the Howdah (${n} Strength 3 hit${n > 1 ? 's' : ''}).`, m.side);
    for (let i = 0; i < n && m.alive; i++) await woundRoll({ str: 3, tgt: m, noMight: 1, groups, label: `Falling S3 → ${nm(m)}` });
    m.st.act = 2; m.st.moved = .001; tray('Rappelling Lines', groups); G.ver++; afterAction(); return false;
  }
  log(`${nm(m)} climbs down the Howdah’s ropes.`, m.side); tray('Rappelling Lines', groups); G.ver++;
  return true;
}
/* The Jump and Climb Tests along a path (Rules Manual p.32-34): 1 - he fails and his Activation ends (a climber falls Prone);
   2-5 - he gets across and stops there; 6 - he carries on. Returns the path he really follows. */
async function obstacleTests(m, pts, charging) {
  const res = { pts, stop: 0, landed: 0, fell: 0, why: '' }, s = samples(pts), cs = crossings(m, pts, s);
  if (!cs.length) return res;
  m.st.jumped = 1;   // whoever Jumps or Climbs cannot shoot this turn
  if (skipsTests(m)) return res;
  const cut = j => pts.slice(0, s[j].i).concat([[s[j].x, s[j].z]]), groups = [];
  const bonus = (flag(m, 'supremeAgility') ? 2 : 0) + (flag(m, 'caveDweller') ? 1 : 0), why = [flag(m, 'supremeAgility') && '+2 Supreme Agility', flag(m, 'caveDweller') && '+1 Cave Dweller'].filter(Boolean).join(', ');
  const mtn = flag(m, 'mountain') || (mGoblin(m) && G.sides[m.side].key === 'MO');
  for (const c of cs) {
    const T = c.kind === 'jump' ? 'Jump Test' : 'Climb Test', over = c.what === 'ledge' ? (c.down ? 'down the ledge' : 'up the ledge') : 'over the ' + c.what;
    let r = Math.min(6, d6() + bonus);
    if (r === 1 && mtn) { groups.push({ label: `Mountain Dweller: ${nm(m)} re-rolls the ${T}`, side: m.side, dice: [1] }); r = Math.min(6, d6() + bonus); }
    if (r === 1 && c.kind === 'jump' && isCav(m) && flag(m, 'expertRider')) { const r2 = Math.min(6, d6() + bonus); groups.push({ label: `Expert Rider re-rolls the ${T}: ${nm(m)}`, side: m.side, dice: [r2], ok: r2 > 1, res: 'the new roll stands' }); r = r2; }   // Expert Rider (Rules Manual p.125): re-roll any Jump Test
    if (r === 1 && isHero(m)) r = await askMight(m, r, 2, T);
    else if (r === 5 && charging && isHero(m)) r = await askMight(m, r, 6, T);
    groups.push({ label: `${T}: ${nm(m)} ${over}${why ? ` (${why})` : ''}`, side: m.side, dice: [r], ok: r > 1, res: r === 1 ? (c.kind === 'climb' ? 'falls' : 'stumbles') : r < 6 ? 'across, stops' : 'carries on' });
    if (r === 6) continue;
    let j = c.j;
    const bad = q => onEdge(m, q.x, q.z);
    if (r === 1 && !(c.kind === 'climb' && c.down)) { j--; while (j > 0 && bad(s[j])) j--; res.why = c.kind === 'climb' ? 'and falls' : `and stops at the ${c.what}`; }
    else { while (j < s.length - 1 && (bad(s[j]) || blockedAt(s[j].x, s[j].z, m))) j++; res.landed = 1; res.why = r === 1 ? 'and falls' : `and stops ${c.what === 'ledge' ? (c.down ? 'below the ledge' : 'on the ledge') : 'behind the ' + c.what}`; }
    res.pts = j > 0 ? cut(j) : [pts[0], pts[0].slice()]; res.stop = 1;
    if (r === 1) { res.landed = 0; res.fell = c.kind === 'climb' ? (c.down ? 1 + Math.max(0, Math.floor(c.h - m.height)) : -1) : 0; res.failed = 1; }
    break;
  }
  tray(cs[0].kind === 'jump' ? 'Jump' : 'Climb', groups);
  return res;
}
/* what follows a failed test: the Activation ends; a climber lies Prone at the foot, hurt if he came from above */
async function afterObstacle(m, run) {
  if (run.failed && isCav(m) && !run.fell) {   // a rider whose Mount refuses the Obstacle is Knocked Flying
    const groups = []; log(`${nm(m)} is thrown from the saddle.`, m.side);
    if (m.gob) await marauderThrown(m, groups);
    else { m.mount = null; sizeModel(m); refigure(m); m.prone = 1; m.st.knocked = 1; setProne(m); await woundRoll({ str: 3, tgt: m, noMight: 1, groups, label: `Knocked Flying S3 → ${nm(m)}` }); }
    tray('Knocked Flying', groups);
  }
  if (run.fell) {
    m.prone = 1; snap(m);
    if (run.fell > 0) { const groups = []; for (let i = 0; i < run.fell && m.alive; i++) await woundRoll({ str: 3, tgt: m, noMight: 1, groups, label: `Falling S3 → ${nm(m)}` }); tray('Falling', groups); }
  }
  if (run.failed) { m.st.act = 2; if (G.cur === m.id) G.cur = null; G.ver++; }
}
/* across an Obstacle and now inside a Control Zone: the closest such enemy must be charged, if the rest of the Move allows it */
function landedFoe(m, run) {
  if (!run.landed || !m.alive || m.st.atDouble != null || engaged(m)) return null;
  return alive(other(m.side)).filter(e => hasCZ(e) && !unseen(m, e) && edge(m, e) < 1 && !czStops(e, m.x, m.z, m)).sort((a, b) => edge(m, a) - edge(m, b)).find(e => chargeSpot(m, e)) || null;
}
/* a charge over a Barrier, or at a model in a Doorway, is remembered for as long as both stand where they are */
function linkCharge(m, e, spot) {
  const door = !spot.over && doorOf(e, m); if (!spot.over && !door) return;
  G.links = (G.links || []).filter(linkOn);
  G.links.push(Object.assign({ a: m.id, d: e.id, ax: m.x, az: m.z, dx: e.x, dz: e.z }, door ? { door: 1 } : {}));
  m.st.overCharge = 1;
}
async function doMove(m, x, z, forAI, quiet) {
  if (flag(m, 'warBeast')) return doTrample(m, x, z, { forAI });
  const reason = canActivate(m, forAI); if (reason) return flash(`${nm(m)}: ${reason}.`);
  if (m.st.moved) return flash(`${nm(m)} has already moved.`);
  if (m.prone) return crawl(m, x, z);   // a Prone model may only Crawl (Rules Manual p.18), or Stand Up
  if (m.on != null && !(await rappelDown(m, x, z))) return;   // Rappelling Lines: climb down from the Howdah first
  const mc = mustCharge(m);
  if (mc) { if (forAI || isAI(m.side)) return doCharge(m, mc, forAI); return flash(`${nm(m)} accepted a Heroic Challenge and must charge ${nm(mc)}.`); }
  const lust = lustTargets(m);
  if (lust.length) { if (forAI || isAI(m.side)) return doCharge(m, lust[0], forAI); return flash(`Lust for Gold: ${nm(m)} must charge ${lust.map(nm).join(' or ')}, who carr${lust.length > 1 ? 'y' : 'ies'} his gold.`); }
  const bz = berserkTarget(m);
  const fc = bz ? [] : forcedCharges(m);
  if (fc.length) { if (forAI || isAI(m.side)) return doCharge(m, fc[0], forAI); return flash(`${flag(m, 'recklessCharge') ? 'Reckless Charge' : m.priceGrief ? 'The Price of Grief' : G.sides[m.side].eorl === G.turn ? 'The Charge of Eorl' : 'Now for wrath, now for ruin'}: ${nm(m)} can charge an enemy, so he must.`); }
  if (bz) { if (forAI || isAI(m.side)) return doCharge(m, bz, forAI); return flash(`${nm(m)} ${bzWhy(m)}: he can charge an enemy, so he must.`); }
  const p = findPath(m, x, z, 'move');
  if (p.err) return flash('Cannot go there: ' + p.err);
  if (p.cost > moveBudget(m) + 1e-6) return flash(`Too far: ${fmt(p.cost)} of ${fmt(moveBudget(m))}.`);
  const t = endTether(m, x, z); if (t) return flash(t);
  if (!await beginActivation(m)) return;
  const run = await obstacleTests(m, p.pts), pts = run.pts, stop = run.stop, was = m.st.walked || 0;
  const last = pts[pts.length - 1], carry = carrying(m);
  undo.push({ id: m.id, x: m.x, z: m.z, rot: m.rot, prev: JSON.stringify(m.st), clean: !stop && !m.st.jumped && !m.st.walked, grp: undoGrp });
  m.rot = Math.atan2(last[0] - pts[pts.length - 2][0], last[1] - pts[pts.length - 2][1]);
  m.x = last[0]; m.z = last[1]; m.st.moved = was + pathCost(m, pts) || .001; G.ver++;
  if (carry) undo[undo.length - 1].drum = carryDrum(m);
  animPath(m, pts);
  log(`${nm(m)} moves ${fmt(m.st.moved)}${stop ? ' ' + run.why : ''}.`, m.side);
  goldPickup(m, pts);
  if (takeShards(m)) undo[undo.length - 1].clean = false;
  if (flag(m, 'fellLight')) { undo[undo.length - 1].clean = false; await fellLight(m); }
  if (stop) await afterObstacle(m, run);
  const foe = stop && landedFoe(m, run); if (foe) return landCharge(m, foe);
  if (!U(m).powers || m.st.cast) finishActivation(m);
  if (!quiet) afterAction();
  return true;
}
/* the length of a path (a list of [x, z] points) */
const polyLen = pts => pts.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
/* Crawling (Rules Manual p.18): a Prone model Moves up to 1″ whatever the terrain, never by a Jump, Leap or Climb.
   It cannot Charge; to do anything else it must Stand Up. */
async function crawl(m, x, z) {
  const p = findPath(m, x, z, 'move');
  if (p.err) return flash('Cannot go there: ' + p.err);
  const d = polyLen(p.pts);
  if (d > 1 + 1e-6) return flash(`${nm(m)} is Prone: a Crawl is 1″ at most (${fmt(d)}″ asked).`);
  if (crossings(m, p.pts).length) return flash(`${nm(m)} is Prone and cannot Jump, Leap or Climb.`);
  if (!await beginActivation(m)) return;
  const last = p.pts[p.pts.length - 1], prev = p.pts[p.pts.length - 2] || [m.x, m.z];
  undo.push({ id: m.id, x: m.x, z: m.z, rot: m.rot, prev: JSON.stringify(m.st), clean: false, grp: undoGrp });
  m.rot = Math.atan2(last[0] - prev[0], last[1] - prev[1]);
  m.x = last[0]; m.z = last[1]; m.st.moved = (m.st.walked || 0) + d || .001; G.ver++;
  animPath(m, p.pts);
  log(`${nm(m)} crawls ${fmt(d)}″ and is still Prone.`, m.side);
  afterAction();   // the activation stays open: Stand Up may follow in the same Move (Rules Manual p.18, Example 18)
  return true;
}
async function landCharge(m, foe) {
  log(`${nm(m)} lands in the Control Zone of ${nm(foe)} and must charge.`, m.side);
  m.st.walked = m.st.moved; m.st.moved = 0;
  await doCharge(m, foe, true);
  if (!m.st.moved) { m.st.moved = m.st.walked; finishActivation(m); }
  return true;
}
/* where a thrower halts on his way into a charge: the first spot along the path 1" from the target; on the spot if he is that close already */
function throwStop(m, e, pts) {
  if (edge(m, e) <= 1) return { x: m.x, z: m.z, cost: 0, pts: null };
  const s = samples(pts); let k = s.findIndex(q => Math.hypot(q.x - e.x, q.z - e.z) - m.r - e.r <= 1.001); if (k < 0) k = s.length - 1;
  while (k > 0 && (onEdge(m, s[k].x, s[k].z) || blockedAt(s[k].x, s[k].z, m, 0))) k--;
  if (!k) return { x: m.x, z: m.z, cost: 0, pts: null };
  const way = pts.slice(0, s[k].i).concat([[s[k].x, s[k].z]]);
  return crossings(m, way).length ? null : { x: s[k].x, z: s[k].z, cost: pathCost(m, way), pts: way };   // nobody throws after a Jump or a Climb
}
/* ---------- Dismounting (Rules Manual p.69) ----------
   At any point of its Move a Cavalry model may Dismount: the rider is placed in base contact with where the Mount stands, not touching
   an enemy, and carries on on foot with his own Move less what he rode. There is no unridden Mount on the table, so it is removed. */
function canDismount(m) {
  if (!G || G.phase !== 'move' || !m.alive || !isCav(m) || m.side !== G.active || m.prone || m.on != null || engaged(m) || m.st.charged || m.st.knocked || m.paralysed || m.fx.transfix || m.st.atDouble === m.id) return false;
  if (m.st.act === 2) return !!(G.lastAct === m.id && G.cur == null && m.st.moved);   // he has just ridden: the last model to move
  return G.cur === m.id || !canActivate(m);
}
function dismountSpot(m, r, px, pz) {
  const a0 = Math.atan2(px - m.x, pz - m.z), R = m.r + r + .01, probe = { r, id: m.id, side: m.side, height: U(m).look ? U(m).look.height : 1.3, st: {}, fx: {}, uid: m.uid };
  for (let k = 0; k < 36; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 18, x = m.x + Math.sin(a) * R, z = m.z + Math.cos(a) * R;
    if (terrainBlock(x, z, r, 1) || Math.abs(x) > HALF - r || Math.abs(z) > HALF - r || levelAt(x, z) !== levelAt(m.x, m.z) || onEdge(probe, x, z)) continue;
    if (G.models.some(o => o.alive && o !== m && o.on == null && Math.hypot(o.x - x, o.z - z) < o.r + r + (o.side === m.side ? -.02 : .06))) continue;
    return { x, z, a };
  }
  return null;
}
async function doDismount(m, px, pz) {
  G.dismount = null;
  if (!canDismount(m)) return refresh();
  const footR = m.gob ? UNITS.gob_w.base / 50 : U(m).base / 50, sp = dismountSpot(m, footR, px, pz);
  if (!sp) { refresh(); return flash(`${nm(m)}: there is no room to dismount.`); }
  if (m.st.act !== 2 && !await beginActivation(m)) return;
  const rode = m.st.moved || m.st.walked || 0, mount = MOUNTS[m.mount.key].naam;
  let riders = [m], stays = null;
  if (m.gob) riders = marauderSplit(m, sp);
  else {
    const beast = m.mount; m.mount = null; delete m.gear.lance;   // a lance is dropped; a war spear is kept
    if (!isHero(m) && m.gear.shield && m.gear.missile && MISSILES[m.gear.missile].bow) {
      const v = isAI(m.side) ? 'bow' : (await ask(`<h3>Dismount</h3><p>On foot ${esc(nm(m))} can carry a shield or a bow, not both. Which one does he keep?</p><div class="btnrow"><button class="seal" data-v="shield">The shield</button><button data-v="bow">The bow</button></div>`, m.side)).v;
      if (v === 'shield') delete m.gear.missile; else delete m.gear.shield;
    }
    const n = m.pass ? passengerOff(m) : null;   // the Passenger Dismounts too and can Move no further
    const was = { x: m.x, z: m.z }; m.x = sp.x; m.z = sp.z; sizeModel(m); refigure(m);
    if (MOUNTS[beast.key].unit) stays = standAlone(Object.assign({}, m, was, { alive: 0 }), beast, MOUNTS[beast.key]);
    if (n) { setDown(n, m); if (Math.hypot(n.x - m.x, n.z - m.z) < n.r + m.r) { const q = dismountSpot(m, n.r, n.x + (n.x - m.x), n.z + (n.z - m.z)); if (q) { n.x = q.x; n.z = q.z; } } refigure(n); }
  }
  m.rot = sp.a; snap(m); undo.length = 0;
  for (const o of riders) { o.st.walked = rode; o.st.moved = 0; o.st.act = o === m ? 1 : 0; o.st.dismounted = 1; }
  G.cur = m.id; setSelFor(m.side, m.id); G.ver++;
  log(`${riders.length > 1 ? `The Goblins of ${nm(m)}` : nm(m)} dismount${riders.length > 1 ? '' : 's'}; the ${mount} ${stays ? 'stays beside him' : 'leaves the battle'}. ${fmt(moveBudget(m))} of Move left.`, m.side);
  if (moveBudget(m) < .05) for (const o of riders) finishActivation(o);
  refresh(); return true;
}
/* Faramir's Charge (Minas Tirith army bonus): when a mounted Faramir Charges, friendly Gondor Cavalry Warriors within 6" of where he began
   his Activation are Fearless until the end of the turn and have +1 Fight if they Charge. He has not moved yet when this is called. */
function faramirCharge(m) {
  if (m.uid !== 'faramir' || armyOf(m) !== 'MT' || !isCav(m)) return;
  const near = alive(m.side).filter(o => o !== m && !isHero(o) && isCav(o) && kwHas(o, 'Gondor') && edge(o, m) <= 6 + 1e-6);
  for (const o of near) o.st.farCharge = 1;
  if (near.length) log(`Faramir’s Charge: ${near.length} Knight${near.length > 1 ? 's' : ''} within 6″ of Faramir ${near.length > 1 ? 'are' : 'is'} Fearless this turn, with +1 Fight on the Charge.`, m.side);
}
/* Pluck (War Bat): when it Charges, it may pick one enemy model on a 25mm base that it moved over; on a D6 of 4+ that model is knocked Prone.
   The path is the charge path (spot.pts). The picked model is the human's choice, the NPC takes the first one in the path. */
async function pluck(m, e, pts, groups) {
  const seen = new Set(), over = [];
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .1));
    for (let k = 0; k <= n; k++) {
      const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n;
      for (const o of G.models) if (o.alive && o !== m && o !== e && o.side !== m.side && o.on == null && U(o).base === 25 && !seen.has(o.id) && Math.hypot(x - o.x, z - o.z) < o.r + m.r - .02) { seen.add(o.id); over.push(o); }
    }
  }
  if (!over.length) return;
  let pick = over[0];
  if (!isAI(m.side) && over.length > 1) {
    const v = (await ask(`<h3>Pluck</h3><p class="sub">${esc(nm(m).split(',')[0])} may pick one enemy on a 25mm base it moved over: on a 4+ it is knocked Prone.</p><div class="btnrow">${over.map((o, i) => `<button data-v="${i}">${esc(nm(o).split(',')[0])}</button>`).join('')}</div>`, m.side)).v;
    pick = over[+v] || over[0];
  }
  const r = d6(), ok = r >= 4 && pick.alive;
  groups.push({ label: `Pluck: ${nm(m)} on ${nm(pick)}`, side: m.side, dice: [r], ok, res: ok ? 'knocked Prone' : 'holds its feet' });
  tray('Pluck', groups);
  if (ok) { await knockOver(pick, groups, m); log(`${nm(pick)} is plucked off its feet by ${nm(m)}.`, m.side); }
}
async function doCharge(m, e, forAI, pref) {
  if (flag(m, 'warBeast')) return doTrample(m, e.x, e.z, { forAI });
  if (e.on != null) return flash(`${nm(e)} rides a War Beast and cannot be charged.`);
  if (ownFriend(m.side, e)) return flash(`Broken Mind: ${nm(e)} is still a friend of ${SIDE[m.side].naam}, who cannot charge him.`);
  if (e.traitor && e.side !== m.side) return flash(`A Traitor Within: ${SIDE[m.side].naam} takes ${nm(e)} for a friend and cannot charge him.`);
  if (e.engine) return flash(`A Siege Engine cannot be charged: move a model into base contact and, if it does nothing else this turn, it disables the engine in the End Phase.`);
  const reason = canActivate(m, forAI); if (reason) return flash(`${nm(m)}: ${reason}.`);
  if (m.st.moved) return flash(`${nm(m)} has already moved.`);
  if (m.st.stunned) return flash(`${nm(m)} was stunned by the Frying Pan and cannot Move this turn.`);
  if (m.prone) return flash(`${nm(m)} is Prone and cannot charge.`);
  if (m.on != null && !(await rappelDown(m, e.x, e.z))) return;   // Rappelling Lines: climb down, then charge
  if (cried(m)) return flash(`Piercing Cry: ${nm(m)} cannot charge this turn.`);
  if (m.arrived === G.turn) return flash(`${nm(m)} has just risen From the Deep and cannot charge this turn.`);
  if (m.st.atDouble != null && m.st.atDouble !== m.id && flag(m, 'cunningMind') && !m.st.act) { m.st.atDouble = null; log(`Cunning Mind: ${nm(m)} ignores the Heroic March and acts as normal.`, m.side); }
  if (m.st.atDouble != null) return flash('No charging while At the Double.');
  const mc = mustCharge(m);
  if (mc && mc !== e) { if (forAI || isAI(m.side)) e = mc; else return flash(`${nm(m)} accepted a Heroic Challenge and must charge ${nm(mc)}.`); }
  const lust = mc ? [] : lustTargets(m);
  if (lust.length && !lust.includes(e)) { if (forAI || isAI(m.side)) e = lust[0]; else return flash(`Lust for Gold: ${nm(m)} must charge ${lust.map(nm).join(' or ')}, who carr${lust.length > 1 ? 'y' : 'ies'} his gold.`); }
  const ghost = e.ringOn && e.side !== m.side && !flag(m, 'willOfEvil');
  if (!ghost && !seesToCharge(m, e)) return flash(`${nm(m)} cannot see ${nm(e)} at the start of its move.`);
  if (ghost && m.st.ghostFail === e.id) return flash(`${nm(m)} has lost sight of ${nm(e)} this turn.`);
  let spot = chargeSpot(m, e, pref); if (!spot) return flash(`${nm(e)} is out of reach.`);
  if (spot.tread && spot.tread.length && !forAI && !isAI(m.side)) {
    const rest = spot.tread.filter(o => !spot.crushed.includes(o)), names = l => l.map(o => esc(nm(o))).join(', ');
    if ((await ask(`<h3>Relentless Advance</h3><p>There is no clear way to ${esc(nm(e))}: ${esc(nm(m))} must charge through friends.${rest.length ? ` A Strength 3 hit on: ${names(rest)}.` : ''}${spot.crushed.length ? ` Slain, because it ends on top of them: ${names(spot.crushed)}.` : ''}</p><div class="btnrow"><button class="seal" data-v="y">Charge through</button><button data-v="n">Do not charge</button></div>`, m.side)).v !== 'y') return;
  }
  if (!await beginActivation(m, true)) return;
  const groups = [];
  if (ghost && !m.st.ringDrag) {
    const pen = Math.floor(Math.max(0, edge(m, e))), auto = flag(m, 'intellect'), r = auto ? [] : [d6(), d6()], need = S(m).i, ok = auto || r[0] + r[1] - pen >= need;
    groups.push({ label: `Intelligence ${nm(m)} ${auto ? '(Superior Intellect)' : need + '+'}${pen && !auto ? ` −${pen} (invisible, ${pen}″ away)` : ''}`, side: m.side, dice: r, ok, res: ok ? 'finds him' : 'cannot find him' });
    tray('Charging an invisible model', groups);
    if (!ok) { m.st.ghostFail = e.id; log(`${nm(m)} cannot find the invisible ${nm(e)} and may charge someone else.`, m.side); refresh(); return afterAction(); }
  }
  if (flag(m, 'fearful') || G.fx.thunder === m.side || G.powers.some(p => p.key === 'instill' && G.models[p.caster].alive && G.models[p.caster].side !== m.side && edge(G.models[p.caster], m) <= 6)) {
    const ok = await courage(m, 'fearful', groups); tray(flag(m, 'fearful') ? 'Fearful' : G.fx.thunder === m.side ? 'Call Thunder' : 'Instill Fear', groups);
    if (!ok) { m.st.noMove = 1; m.st.act = 2; G.cur = null; log(`${nm(m)} dares not charge.`, m.side); return afterAction(); }
  }
  if (terrorOf(e, m) && !m.st.ringDrag) {
    const ok = await courage(m, 'terror', groups, { vs: e }); tray('Terror', groups);
    if (!ok) { m.st.noMove = 1; m.st.act = 2; G.cur = null; if (flag(e, 'visage')) m.st.visage = 1; log(`${nm(m)} freezes in terror before ${nm(e)}${flag(e, 'visage') ? ' (Visage of Terror: no shooting, and no Heroic Combat move, this turn)' : ''}.`, m.side); return afterAction(); }
  }
  faramirCharge(m);
  // a throwing weapon may be hurled at the model about to be charged (Rules Manual p.107): the thrower halts 1" away, throws
  // without the -1 for moving, then completes the charge, or goes on with the rest of his Move if the target falls
  let threw = false;
  const tKey = flag(m, 'trollChain') ? 'chain' : shieldReady(m) && !(m.gear.missile && MISSILES[m.gear.missile].thrown) ? 'shieldthrow' : [m.gear.missile, m.gear.missile2].find(k => k && MISSILES[k].thrown), TW = tKey && MISSILES[tKey];
  if (TW && TW.thrown && !engaged(m) && !m.st.shots && !m.st.threw && !m.st.jumped) {
    const keep = m.gear.missile, x0 = m.x, z0 = m.z, halt = throwStop(m, e, spot.pts);
    m.gear.missile = tKey; if (tKey === 'shieldthrow') m.gear.missileKeep = keep;
    if (halt) { m.x = halt.x; m.z = halt.z; G.ver++; }
    const info = halt ? shotInfo(m, e) : { err: 'no room' };
    if (halt) { m.x = x0; m.z = z0; G.ver++; }
    if (!info.err) {
      let go;
      if (isAI(m.side)) go = window.AI && AI.throwOnCharge ? AI.throwOnCharge(m, e, info) : true;
      else go = (await ask(`<h3>Throw during the charge?</h3><p class="sub">${esc(nm(m).split(',')[0])} may halt 1″ from ${esc(nm(e).split(',')[0])}, hurl the ${esc(TW.naam)} (S${TW.s}) and then finish the charge. It then cannot shoot in the Shoot Phase this turn.</p>
        <div class="btnrow"><button class="seal" data-v="y">Throw, then charge</button><button data-v="n">Just charge</button></div>`, m.side)).v === 'y';
      if (go) {
        threw = true;
        undo.push({ id: m.id, x: m.x, z: m.z, rot: m.rot, prev: JSON.stringify(m.st), clean: false });
        if (halt.cost) { m.x = halt.x; m.z = halt.z; m.st.walked = (m.st.walked || 0) + halt.cost; G.ver++; animPath(m, halt.pts); if (!FAST) await sleep(500); }
        await doShoot(m, e, { charge: true });
        m.st.shots = Math.max(1, shotsAllowed(m)); m.st.threw = 1;
      }
    }
    if (!flag(m, 'trollChain') && !(TW.smoke && m.smokeOut)) m.gear.missile = keep;
    delete m.gear.missileKeep;
    if (threw && !m.alive) return afterAction();
    if (threw && !e.alive) { log(`${nm(e)} falls before the charge: ${nm(m)} may still move or charge another enemy (${fmt(moveBudget(m))} left).`, m.side); G.ver++; refresh(); return afterAction(); }
    if (threw && touching(m, e)) {
      m.st.charged = 1; m.st.moved = (m.st.walked || 0) + .001; m.st.chargeTerrain = inDifficult(m.x, m.z); if (G.mv && G.mv.sub === 'heroic') m.st.hmCharge = 1;
      m.rot = Math.atan2(e.x - m.x, e.z - m.z); snapRot(m); e.rot = Math.atan2(m.x - e.x, m.z - e.z); snapRot(e); G.ver++;
      log(`${nm(e)} is dragged into base contact: the charge is made without ${nm(m)} taking a step.`, m.side);
      if (!U(m).powers || m.st.cast) finishActivation(m);
      afterAction(); return true;
    }
    if (threw) { spot = chargeSpot(m, e, pref); if (!spot) { log(`${nm(e)} is no longer within reach.`, m.side); finishActivation(m); refresh(); return afterAction(); } }
  }
  const run = await obstacleTests(m, spot.pts, 1), was = m.st.walked || 0;
  if (run.stop) {   // the charge breaks off at the Obstacle
    const pts = run.pts, last = pts[pts.length - 1];
    undo.push({ id: m.id, x: m.x, z: m.z, rot: m.rot, prev: JSON.stringify(m.st), clean: false });
    m.x = last[0]; m.z = last[1]; m.st.moved = was + pathCost(m, pts) || .001; G.ver++; animPath(m, pts);
    log(`${nm(m)} sets out to charge ${nm(e)} ${run.why}.`, m.side);
    await relentlessHits(m, pts, groups);
    await afterObstacle(m, run);
    const foe = landedFoe(m, run); if (foe) return landCharge(m, foe);
    if (!U(m).powers || m.st.cast) finishActivation(m);
    afterAction(); return true;
  }
  unmask(m, 'charges');
  const whirl = [e, ...(spot.also || [])].filter(t => t.alive && G.sides[t.side].key === 'LA' && kwHas(t, 'Rivendell') && !isCav(t) && !engaged(t) && !t.st.whirled);
  undo.push({ id: m.id, x: m.x, z: m.z, rot: m.rot, prev: JSON.stringify(m.st), t: { id: e.id, rot: e.rot }, clean: !groups.length && !threw && !whirl.length && !m.st.jumped && !was });
  m.x = spot.x; m.z = spot.z; m.st.moved = was + spot.cost || .001; m.st.charged = 1; m.st.chargeTerrain = inDifficult(m.x, m.z); if (G.mv && G.mv.sub === 'heroic') m.st.hmCharge = 1;
  m.rot = Math.atan2(e.x - m.x, e.z - m.z); e.rot = Math.atan2(m.x - e.x, m.z - e.z); snapRot(e); linkCharge(m, e, spot); G.ver++;
  animPath(m, spot.pts);
  log(`${nm(m)} charges ${nm(e)}${spot.also && spot.also.length ? ' and ' + spot.also.map(nm).join(' and ') : ''} (${fmt(spot.cost)})${spot.over || (G.links || []).some(L => L.a === m.id && linkOn(L)) ? ', who defends his position' : ''}.`, m.side);
  goldPickup(m, spot.pts);
  if (spot.tread && spot.tread.length) { undo[undo.length - 1].clean = false; await relentlessHits(m, spot.pts, groups); }
  if (takeShards(m)) undo[undo.length - 1].clean = false;
  if (flag(m, 'pluck')) await pluck(m, e, spot.pts, groups);
  if (whirl.length) await whirlOfSteel(m, whirl);
  if (flag(m, 'fellLight')) { undo[undo.length - 1].clean = false; await fellLight(m); }
  if (!U(m).powers || m.st.cast) finishActivation(m);
  afterAction();
  return true;
}
/* ---------- Heroic Challenge (Rules Manual 2024, p.68-69) ----------
   G.chal holds { by, tgt, acc }: it lasts until one of the two Heroes is slain. */
const chalList = () => (G.chal || (G.chal = []));
const tierRank = m => TIERS[m.tier] ? TIERS[m.tier].rank : 0;
const chalLive = c => G.models[c.by].alive && G.models[c.tgt].alive;
/* does m get the Challenge bonus against t? */
const chalFoe = (m, t) => !!(G && G.chal && G.chal.some(c => chalLive(c) && ((c.by === m.id && c.tgt === t.id) || (c.acc && c.tgt === m.id && c.by === t.id))));
function challengeTargets(m) {
  const L = chalList();
  if (m.ringOn || L.some(c => chalLive(c) && (c.by === m.id || (c.acc && c.tgt === m.id)))) return [];
  return foesOf(m.side).filter(e => isHero(e) && !e.ringOn && tierRank(e) >= tierRank(m) && edge(m, e) <= 6
    && !L.some(c => chalLive(c) && c.acc && (c.by === e.id || c.tgt === e.id))
    && !L.some(c => !c.acc && c.by === e.id && c.tgt === m.id));
}
/* Unbreakable Bond (Elladan / Elrohir): a Hero Engaged with the model that slew his brother must declare a free Heroic Challenge against him
   (even if he could not declare one normally, and whatever the tier) unless a Challenge already stands between them */
function bondKiller(m) {
  const b = flag(m, 'twin'); if (!b || !m.alive) return null;
  const br = G.models.find(o => o.uid === b && o.side === m.side && !o.alive);
  const k = br && br.slayer != null ? G.models[br.slayer] : null;
  if (!k || !k.alive || !isHero(k) || k.side === m.side || !touching(m, k)) return null;
  const L = chalList();
  if (L.some(c => chalLive(c) && (c.by === m.id || c.tgt === m.id || c.by === k.id || c.tgt === k.id))) return null;
  if (L.some(c => !c.acc && c.by === k.id && c.tgt === m.id)) return null;   // he already declined this model's Challenge
  return k;
}
async function issueChallenge(m, only) {
  const tg = only ? [only] : challengeTargets(m); if (!m.alive || !tg.length) return;
  let t;
  if (isAI(m.side)) t = tg.slice().sort((a, b) => tierRank(b) - tierRank(a) || S(a).f - S(b).f || a.w - b.w)[0];
  else if (tg.length === 1) t = tg[0];
  else { const r = await ask(`<h3>Heroic Challenge</h3><p>Whom does ${esc(nm(m))} challenge?</p><div class="choice">${tg.map(e => `<button data-v="${e.id}">${esc(nm(e))}</button>`).join('')}</div>`, m.side); t = G.models[+r.v] || tg[0]; }
  let acc;
  if (t.general && G.sides[t.side].key === 'NUM' && U(t).unique) acc = true;   // The Line of Kings (Numenor): the General must accept
  else if (isAI(t.side)) acc = S(t).f + t.w + might(t) >= S(m).f + m.w + might(m) - 1;
  else acc = (await ask(`<h3>Heroic Challenge</h3><p>${esc(nm(m))} challenges ${esc(nm(t))}.</p>
    <p class="sub">Accept: both Heroes get +1 Attack and +1 To Wound against each other while they fight, and must charge each other until one falls. Decline: only the challenger gets the bonus, and ${esc(nm(t).split(',')[0])} may never challenge him back.</p>
    <div class="btnrow"><button class="seal" data-v="y">Accept</button><button data-v="n">Decline</button></div>`, t.side)).v === 'y';
  chalList().push({ by: m.id, tgt: t.id, acc: acc ? 1 : 0 });
  log(`${nm(m)} challenges ${nm(t)}, who ${acc ? 'accepts' : 'declines'}.`, m.side);
  tray('Heroic Challenge', [{ label: `${nm(m)} → ${nm(t)}`, side: m.side, dice: [], ok: acc, res: acc ? 'accepted' : 'declined' }]);
  G.ver++;
}
/* an accepted Challenge: when either Hero Activates he must charge the other if he can */
function mustCharge(m) {
  if (cried(m)) return null;
  if (!G.chal || m.st.ringDrag) return null;
  const c = G.chal.find(c => c.acc && chalLive(c) && (c.by === m.id || c.tgt === m.id)); if (!c) return null;
  const f = G.models[c.by === m.id ? c.tgt : c.by];
  if (touching(m, f) || (f.ringOn && !flag(m, 'willOfEvil')) || !seesToCharge(m, f)) return null;
  return chargeSpot(m, f) ? f : null;
}
/* ---------- Skin-changer (Beorn and Grimbeorn, Tabletop Admiral) ----------
   At the start of his Activation the model may change form: the other form is placed in base contact
   with him (not if there is no room), then he carries on with his Activation and may still charge.
   Wounds, Might, Will and Fate stay the same: it is one model object whose profile (uid) changes. */
const formName = uid => UNITS[uid].kw.includes('Bear') ? 'Bear' : 'Man';
function canChangeForm(m) {
  if (!flag(m, 'skinChanger') || !m.alive || !G || G.phase !== 'move' || m.side !== G.active || !U(m).form) return false;
  if (m.st.formed || m.st.moved || m.st.cast || m.st.sang || m.st.shots || engaged(m)) return false;
  if (G.cur !== m.id && canActivate(m, true)) return false;
  if (G.cur === m.id && m.st.act !== 1) return false;
  if (berserkTarget(m)) return false; // Berserk: he must charge instead
  return !!formSpot(m, U(m).form);
}
/* where the new form goes: in base contact with the old one, on open ground, not touching an enemy; towards pref (or the nearest enemy) if possible */
function formSpot(m, nu, pref) {
  const r2 = UNITS[nu].base / 50, probe = { r: r2 }, R = m.r + r2 + .01;
  const foe = pref || foesOf(m.side).filter(e => !e.ringOn).sort((a, b) => cdist(a, m) - cdist(b, m))[0];
  const a0 = foe ? Math.atan2(foe.x - m.x, foe.z - m.z) : m.rot;
  for (let k = 0; k < 32; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 16, x = m.x + Math.sin(a) * R, z = m.z + Math.cos(a) * R;
    if (blockedAt(x, z, probe, 1)) continue;
    if (alive(other(m.side)).some(e => Math.hypot(e.x - x, e.z - z) - e.r - r2 <= .06)) continue;
    return { x, z };
  }
  return null;
}
async function changeForm(m, pref) {
  if (!canChangeForm(m)) return false;
  const nu = U(m).form, spot = formSpot(m, nu, pref);
  if (!spot) { flash(`${nm(m)}: there is no room to place the ${formName(nu)}.`); return false; }
  if (!await beginActivation(m)) return false;
  if (!m.alive) return false;
  const was = nm(m), x0 = m.x, z0 = m.z;
  m.uid = nu; m.x = spot.x; m.z = spot.z; m.st.formed = 1;
  m.rot = Math.atan2(spot.x - x0, spot.z - z0);
  if (UNITS[nu].missile) m.gear.missile = UNITS[nu].missile; else delete m.gear.missile;
  sizeModel(m); refigure(m); undo.length = 0; G.ver++;
  log(`Skin-changer: ${was} becomes ${nm(m)}.`, m.side);
  refresh();
  return true;
}
const bzWhy = m => lordsWill(m) ? 'must do his lord’s will' : m.st.mindless ? 'fails his Intelligence Test (Mindless Killers)' : 'is Berserk';
/* Reckless Charge (Théodred), all Cavalry of Ride Out ("Now for wrath, now for ruin, and the red dawn") and, once Théoden or Éowyn has fallen, The Price of Grief (Éomer): when he Moves he must Charge if possible.
   Returns the enemies he can charge, the nearest first. */
function forcedCharges(m) {
  if (!(flag(m, 'recklessCharge') || m.priceGrief || (armyOf(m) === 'RO' && isCav(m)) || (isCav(m) && G.sides[m.side].eorl === G.turn)) || !m.alive || m.st.moved || m.prone || m.fx.hmarch || m.st.atDouble != null || engaged(m) || m.arrived === G.turn || m.st.noMove || m.st.stunned) return [];
  const list = [];
  for (const e of foesOf(m.side)) {
    if (e.ringOn || e.traitor || e.on != null || e.engine || edge(m, e) > moveBudget(m) + .2 || !seesToCharge(m, e)) continue;
    const sp = chargeSpot(m, e); if (sp && !endTether(m, sp.x, sp.z)) list.push({ e, c: sp.cost });
  }
  return list.sort((a, b) => a.c - b.c).map(o => o.e);
}
/* Berserk (Beorn the Bear): if at the start of his Activation he can charge an enemy, he must */
function berserkTarget(m) {
  // Unbreakable Bond (Elladan / Elrohir): once the brother is slain, the model must Charge an enemy if it can, and prefers the model that slew him
  const brother = flag(m, 'twin') ? G.models.find(o => o.uid === flag(m, 'twin') && o.side === m.side && !o.alive) : null;
  const bond = !!brother;
  if (!(flag(m, 'berserk') || bond || m.st.mindless || lordsWill(m)) || !m.alive || m.st.formed || m.st.moved || m.prone || m.st.atDouble != null || engaged(m) || m.arrived === G.turn || cried(m) || m.st.noMove) return null;
  let best = null, killer = null;
  for (const e of foesOf(m.side)) {
    if (e.ringOn || edge(m, e) > moveBudget(m) + .2 || !seesToCharge(m, e)) continue;
    const sp = chargeSpot(m, e); if (!sp || endTether(m, sp.x, sp.z)) continue;
    if (bond && brother.slayer === e.id) killer = { e, c: sp.cost };
    if (!best || sp.cost < best.c) best = { e, c: sp.cost };
  }
  if (killer) return killer.e;   // Unbreakable Bond: prioritise the model that killed the brother
  return best ? best.e : null;
}
/* ---------- The One Ring (Isildur) ---------- */
const onlyVsInvisible = o => { const foes = alive(other(o.side)).filter(e => touching(e, o)); return foes.length > 0 && foes.every(e => e.ringOn); };
const canRing = m => m.gear.ring && m.alive && !m.st.moved && !engaged(m) && (!canActivate(m) || G.cur === m.id);
async function ringPut(m) {
  if (!canRing(m) || m.ringOn) return;
  if (!await beginActivation(m)) return;
  const groups = [];
  m.ringOn = 1; m.st.ringWill = 1;
  log(`${nm(m)} puts on the One Ring and vanishes from sight.`, m.side);
  if (isCav(m)) { log(`${nm(m)}'s horse bolts and flees the battle.`, m.side); m.mount.alive = 0; await thrown(m, groups); }
  setGhost(m); if (groups.length) tray('The One Ring', groups);
  G.ver++; refresh();
}
async function ringOff(m) {
  if (!canRing(m) || !m.ringOn || m.st.ringStuck) return;
  if (!await beginActivation(m)) return;
  const groups = [], ok = await courage(m, 'ring', groups); tray('The One Ring', groups);
  if (ok) { m.ringOn = 0; setGhost(m); log(`${nm(m)} takes off the One Ring.`, m.side); }
  else { m.st.ringStuck = 1; log(`${nm(m)} cannot bring himself to take off the Ring this turn.`, m.side); }
  G.ver++; refresh();
}
/* Sauron's Will: at the start of the Ringbearer's Activation, on a 1-2 the enemy moves him (here: towards and into the nearest enemy) */
/* Sauron's Will: 3+ keeps control; Call of Morgul (an enemy Minas Morgul army) makes it 4+ */
const ringNeed = m => G.sides[other(m.side)] && G.sides[other(m.side)].key === 'MM' ? 4 : 3;
async function sauronsWill(m) {
  let r = d6(); const groups = [];
  // Call of Morgul (Minas Morgul): -1 on the roll, so the Ring-bearer needs a 4+
  const need = ringNeed(m);
  if (r < need) r = await askMight(m, r, need, 'Sauron’s Will');
  groups.push({ label: `Sauron’s Will: ${nm(m)} (${need}+${need > 3 ? ', Call of Morgul' : ''})`, side: m.side, dice: [r], ok: r >= need, res: r >= need ? 'keeps control' : 'the Ring pulls him' });
  tray('The One Ring', groups);
  if (r >= need) return true;
  m.st.ringDrag = 1;
  if (!isAI(other(m.side))) { await steerRingbearer(m, other(m.side)); if (undo.length) undo[undo.length - 1].clean = false; finishActivation(m); afterAction(); return false; }
  log(`Sauron’s Will: the Ring drags ${nm(m)} towards the enemy.`, other(m.side));
  const foe = alive(other(m.side)).filter(e => !e.ringOn).sort((a, b) => cdist(a, m) - cdist(b, m))[0];
  let done = false;
  if (foe && chargeSpot(m, foe) && canSee(m, foe)) done = await doCharge(m, foe, true);
  if (!done && foe) {
    const L = cdist(foe, m) || 1, dx = (foe.x - m.x) / L, dz = (foe.z - m.z) / L;
    for (const k of [1, .75, .5, .25]) { const d = Math.min(moveBudget(m) * k, Math.max(0, edge(m, foe) - 1.2)); if (d < .3) break; if (await doMove(m, m.x + dx * d, m.z + dz * d, true, true)) { done = true; break; } }
  }
  finishActivation(m); afterAction();
  return false;
}
/* Sauron's Will, with a human opponent: that player makes the Ringbearer's move, and may make him Charge (he passes the Terror
   Test). He cannot be made to take off the Ring, pick anything up or leave the table. */
async function steerRingbearer(m, s) {
  log(`Sauron’s Will: ${SIDE[s].naam} moves ${nm(m)} this Activation.`, s);
  const mv = moveBudget(m), charges = alive(s).filter(e => canSee(m, e) && !touching(m, e)).map(e => ({ e, sp: chargeSpot(m, e) })).filter(o => o.sp).sort((a, b) => a.sp.cost - b.sp.cost).slice(0, 8);
  const r = await ask(`<h3>Sauron’s Will</h3><p>The Ring has mastered ${esc(nm(m))}. You move him this Activation, up to ${fmt(mv)}, or make him charge one of your models.</p><div class="btnrow col">${charges.map(o => `<button data-v="c${o.e.id}">Charge ${esc(nm(o.e))} (${fmt(o.sp.cost)})</button>`).join('')}<button class="seal" data-v="m">Move him: click a spot</button><button data-v="n">Leave him where he is</button></div>`, s);
  if (r.v[0] === 'c') return void await doCharge(m, G.models[+r.v.slice(1)], true);
  if (r.v !== 'm') return;
  await new Promise(done => { G.compel = { caster: alive(s)[0].id, target: m.id, full: 3, done }; G.ver++; refresh(); flash(`Click where ${nm(m)} must go (max ${fmt(mv)}).`); });
}
/* see-through while the Ring is worn */
function setGhost(m) {
  const g = objs[m.id]; if (!g || !g.userData.body) return;
  g.userData.body.traverse(o => {
    if (!o.isMesh) return;
    if (m.ringOn) { if (!o.userData.mat0) { o.userData.mat0 = o.material; const mk = x => { const c = x.clone(); c.transparent = true; c.opacity = .28; c.depthWrite = false; return c; }; o.material = Array.isArray(o.material) ? o.material.map(mk) : mk(o.material); } }
    else if (o.userData.mat0) { o.material = o.userData.mat0; delete o.userData.mat0; }
  });
}
/* The Last Alliance: the Shards of Narsil. Isildur takes them up by ending a move in contact with them. */
function takeShards(m) {
  if (!flag(m, 'shards') || m.shardsHeld || m.st.ringDrag) return false;
  const o = liveProps().find(p => p.kind === 'shards' && p.side === m.side && Math.hypot(m.x - p.x, m.z - p.z) - m.r - p.r <= 1 + 1e-6);
  if (!o) return false;
  o.gone = 1; m.shardsHeld = 1; G.ver++;
  log(`${nm(m)} takes up the shards of Narsil: +1 To Wound with Strikes for the rest of the battle.`, m.side);
  return true;
}
/* The Last Alliance: Whirl of Steel. A Rivendell Infantry model that was not Engaged, charged for the first time this turn, rolls a D6: a 6 wounds the charger. */
async function whirlOfSteel(m, list) {
  const groups = [];
  for (const t of list) {
    if (!m.alive) break;
    t.st.whirled = 1;
    const r = d6(); groups.push({ label: `Whirl of Steel: ${nm(t)}`, side: t.side, dice: [r], ok: r === 6, res: r === 6 ? 'a Wound' : 'no harm' });
    if (r !== 6) continue;
    let part = 'rider';
    if (isCav(m)) { const p = d6(); part = p <= 3 ? 'mount' : 'rider'; groups.push({ label: 'Mount or rider', side: t.side, dice: [p], ok: true, res: part === 'mount' ? MOUNTS[m.mount.key].naam : 'the rider' }); }
    log(`Whirl of Steel: ${nm(t)} meets the charge of ${nm(m)} with a flash of blades.`, t.side);
    await wound(m, part, t, groups);
  }
  tray('Whirl of Steel', groups); G.ver++;
}
function terrorOf(e, m) { return !!(flag(e, 'terror') || (e.gob && isCav(e)) || (flag(e, 'spiderKin') && alive(e.side).some(o => o !== e && kwHas(o, 'Spider') && edge(o, e) <= 3)) || e.fx.lay || G.powers.some(p => p.key === 'terrifying' && p.caster === e.id) || (e.gear.brand && (isCav(m) || flag(m, 'beast')))); }
const RING = Array.from({ length: 36 }, (_, i) => i / 36 * Math.PI * 2);
const spotCache = new Map();
/* Spots in base contact with e. With pref: the reachable spot nearest that point; otherwise the cheapest. */
function contactSpots(m, e, gap, pref, mode, ok) {
  const budget = moveBudget(m) - (mode === 'charge' && drumBonus(m) ? 3 : 0), key = [m.id, e.id, gap, mode, G.ver, budget, pref ? Math.round(pref.x * 4) + ',' + Math.round(pref.z * 4) : '', relent ? 'r' + (relent.land || 0) : ''].join('|');
  if (spotCache.has(key)) return spotCache.get(key);
  const door = mode === 'charge' ? doorOf(e, m) : null;
  const ring = RING.map(a => ({ x: e.x + Math.sin(a) * (e.r + m.r + gap), z: e.z + Math.cos(a) * (e.r + m.r + gap) }));
  if (mode === 'charge') {
    // spots in base contact with the target and a second enemy next to it, so one charge can reach both
    const R1 = e.r + m.r + gap;
    for (const o of alive(e.side)) {
      if (o === e || o.traitor) continue;
      const R2 = o.r + m.r + gap, d = Math.hypot(o.x - e.x, o.z - e.z);
      if (d >= R1 + R2 || d <= Math.abs(R1 - R2)) continue;
      const a = (R1 * R1 - R2 * R2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, R1 * R1 - a * a)), ux = (o.x - e.x) / d, uz = (o.z - e.z) / d;
      for (const sg of [-1, 1]) ring.push({ x: e.x + ux * a - uz * h * sg, z: e.z + uz * a + ux * h * sg, both: o });
    }
  }
  const cands = ring
    .map(c => Object.assign(c, { d: Math.hypot(c.x - m.x, c.z - m.z), p: pref ? Math.hypot(c.x - pref.x, c.z - pref.z) : 0 }))
    .filter(c => c.d <= budget + 1e-6 || (c.d < .02))
    .filter(c => (!LEDGES.length || Math.abs(levelAt(c.x, c.z) - levelAt(e.x, e.z)) < .3) && !(door && doorTaken(door, e, c.x, c.z)))
    .filter(c => !endBlocked(m, c.x, c.z, mode === 'charge' ? e : null) && (!ok || ok(c)));
  cands.sort((a, b) => pref ? a.p - b.p : a.d - b.d);
  let best = null;
  for (const c of cands) {
    if (!pref && best && c.d >= best.cost) break;
    const p = c.d < .02 ? { pts: [[m.x, m.z], [c.x, c.z]], cost: 0 } : findPath(m, c.x, c.z, mode, mode === 'charge' ? e : null);
    if (p.err || p.cost > budget + 1e-6) continue;
    if (endTether(m, c.x, c.z)) continue;
    if (!best || (!pref && p.cost < best.cost)) best = { x: c.x, z: c.z, cost: p.cost, pts: p.pts, also: mode === 'charge' ? alive(e.side).filter(o => o !== e && !o.traitor && Math.hypot(c.x - o.x, c.z - o.z) - o.r - m.r < .03) : [] };
    if (pref) break;
  }
  if (spotCache.size > 300) spotCache.clear();
  spotCache.set(key, best);
  return best;
}
function chargeSpot(m, e, pref) {
  if (e.engine || e.on != null || (e.traitor && e.side !== m.side) || ownFriend(m.side, e)) return null;
  const s = contactSpots(m, e, .005, pref, 'charge'), o = overSpot(m, e); if (!s && !o && flag(m, 'relentless')) return relentSpot(m, e, pref); if (!s || !o) return s || o;
  if (pref) return Math.hypot(pref.x - o.x, pref.z - o.z) < Math.hypot(pref.x - s.x, pref.z - s.z) ? o : s;
  return crossings(m, s.pts).length ? o : s;   // round the Barrier when he can, over it when he would have to jump or climb
}
/* Relentless Advance (Gundabad Ogre): with no clear way to the enemy it charges through friendly Orcs, Goblins and Bats. First a place that is free
   of friends; ending on top of one, which slays him, is only offered to a player. */
function relentSpot(m, e, pref) {
  let s = null;
  try { for (const land of isAI(m.side) ? [0] : [0, 1]) { relent = { id: m.id, land }; s = contactSpots(m, e, .005, pref, 'charge'); if (s) break; } } finally { relent = null; }
  return s && Object.assign({}, s, trodden(m, s.pts));
}
/* the friends a charge along these points goes through, and those it ends on top of */
function trodden(m, pts) {
  const last = pts[pts.length - 1], hit = (o, x, z) => Math.hypot(x - o.x, z - o.z) < o.r + m.r - .02, path = samples(pts);
  const tread = alive(m.side).filter(o => !hiddenM(o) && relentFriend(m, o) && path.some(p => hit(o, p.x, p.z)));
  return { tread, crushed: tread.filter(o => hit(o, last[0], last[1])) };
}
async function relentlessHits(m, pts, groups) {
  if (!flag(m, 'relentless')) return;
  const { tread, crushed } = trodden(m, pts); if (!tread.length) return;
  log(`Relentless Advance: ${nm(m)} charges through ${tread.map(nm).join(', ')}.`, m.side);
  for (const o of tread) if (crushed.includes(o)) { groups.push({ label: `Relentless Advance: ${nm(m)} ends on top of ${nm(o)}`, side: m.side, dice: [], ok: false, res: 'slain' }); kill(o, `is trampled by ${nm(m)}`); }
    else await woundRoll({ str: 3, tgt: o, noMight: 1, groups, label: `Relentless Advance S3 → ${nm(o)}` });
  tray('Relentless Advance', groups); G.ver++;
}
const canSpear = m => !!(m.gear.spear || (flag(m, 'spearMastery') && (m.gear.missile === 'tspear' || m.gear.missile2 === 'tspear')) || flag(m, 'chittering'));   // Chittering Hordes: supports as if it had a spear
/* a friend this spear can support: in combat (or just charged), and the spot behind must not touch an enemy */
function supportSpot(m, f, pref) {
  if (!canSpear(m) || f === m || f.side !== m.side || !f.alive || (flag(m, 'chittering') && !flag(f, 'chittering')) || !(engaged(f) || (m.gear.pike && f.gear.pike && supportingNow(f)))) return null;
  const en = alive(other(m.side));
  return contactSpots(m, f, .005, pref, 'move', c => en.every(o => Math.hypot(c.x - o.x, c.z - o.z) - o.r - m.r > .05));
}
const supportingNow = m => canSpear(m) && m.alive && !engaged(m) && !m.prone && alive(m.side).some(o => o !== m && touching(o, m) && (engaged(o) || (m.gear.pike && o.gear.pike && !engaged(o) && o !== m && alive(m.side).some(q => q !== o && q !== m && engaged(q) && touching(q, o)))));
function supportReach(m) {
  if (!canSpear(m) || m.st.moved || engaged(m) || m.prone) return [];
  const b = moveBudget(m);
  return alive(m.side).filter(o => o !== m && engaged(o) && edge(m, o) <= b + .05);
}
async function doSupport(m, f, forAI, pref) {
  const reason = canActivate(m, forAI); if (reason) return flash(`${nm(m)}: ${reason}.`);
  if (m.st.moved) return flash(`${nm(m)} has already moved.`);
  if (m.prone) return flash(`${nm(m)} is Prone: choose Stand up first.`);
  const spot = supportSpot(m, f, pref); if (!spot) return flash(`${nm(m)} cannot reach a spot behind ${nm(f)}.`);
  if (!await beginActivation(m)) return;
  undo.push({ id: m.id, x: m.x, z: m.z, rot: m.rot, prev: JSON.stringify(m.st), clean: 1 });
  const foe = alive(other(m.side)).filter(o => touching(o, f)).sort((a, b) => cdist(a, f) - cdist(b, f))[0];
  m.x = spot.x; m.z = spot.z; m.st.moved = spot.cost || .001; m.st.supports = f.id;
  m.rot = foe ? Math.atan2(foe.x - m.x, foe.z - m.z) : Math.atan2(f.x - m.x, f.z - m.z); G.ver++;
  animPath(m, spot.pts);
  log(`${nm(m)} moves ${fmt(spot.cost)} to support ${nm(f)} with its spear.`, m.side);
  if (!U(m).powers || m.st.cast) finishActivation(m);
  afterAction();
  return true;
}
/* clicking the ground close to an enemy or to a friend in combat snaps into base contact */
/* ---------- group movement ---------- */
const group = new Set();
let groupMode = false, undoGrp = null, grpSeq = 0;
const groupable = m => G && m && m.alive && mine(m.side) && (G.phase === 'deploy' ? !isAI(m.side) && canDeployNow(m) : G.phase === 'move' && m.side === G.active && !m.st.moved && !m.prone && !engaged(m) && (!canActivate(m) || G.cur === m.id));
const gCen = () => { const l = groupList(); return l.length ? [l.reduce((a, m) => a + m.x, 0) / l.length, l.reduce((a, m) => a + m.z, 0) / l.length] : [0, 0]; };
const groupSide = () => { const f = [...group].map(i => G.models[i]).find(Boolean); return f && f.side; };
const groupList = () => [...group].map(i => G.models[i]).filter(groupable);
function clearGroup() { group.clear(); }
function toggleGroup(m) {
  if (!groupable(m)) return flash(`${nm(m)} cannot join a group move now.`);
  if (group.size && groupSide() !== m.side) group.clear();
  const s = selM(); if (s && groupable(s) && s.side === m.side && (!groupMode || group.size)) group.add(s.id);
  if (group.has(m.id) && group.size > 1) { group.delete(m.id); if (sel === m.id) sel = [...group][0]; }
  else { group.add(m.id); sel = m.id; }
  const n = groupList().length;
  flash(n > 1 ? `${n} models in the group. Tap the board to move them together.` : `${nm(m)} selected. Tap more models to add them.`);
  clearPrev(); refresh();
}
function selectFormation(m) {
  // every free model of this side linked to m by gaps of at most 1″
  const pool = alive(m.side).filter(groupable), set = new Set([m.id]), queue = [m];
  while (queue.length) { const a = queue.pop(); for (const b of pool) if (!set.has(b.id) && edge(a, b) <= 1.01) { set.add(b.id); queue.push(b); } }
  group.clear(); for (const id of set) group.add(id); sel = m.id;
  flash(`${set.size} models selected. Click the board to move them together; Shift+click adds or removes a model.`);
  refresh();
}
/* where each member would end, keeping the formation; members that cannot go all the way go as far as they can */
function groupPlan(dx, dz, exact) {
  const L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const mem = groupList().sort((a, b) => (b.x * ux + b.z * uz) - (a.x * ux + a.z * uz));
  const taken = [], plan = [];
  const free = (m, x, z) => !blockedAt(x, z, m, 0) || mem.includes(G.models.find(o => o.alive && o !== m && Math.hypot(x - o.x, z - o.z) < o.r + m.r - .02));
  for (const m of mem) {
    let got = null;
    for (const k of [1, .85, .7, .55, .4, .25]) {
      const x = m.x + dx * k, z = m.z + dz * k;
      if (Math.abs(x) > HALF - m.r || Math.abs(z) > HALF - m.r) continue;
      if (taken.some(t => Math.hypot(t.x - x, t.z - z) < t.r + m.r - .02)) continue;
      const bl = endBlocked(m, x, z); if (bl && !(bl === 'another model' && free(m, x, z))) continue;
      if (endTether(m, x, z)) continue;
      if (exact) { const p = findPath(m, x, z, 'move'); if (p.err || p.cost > moveBudget(m) + 1e-6) continue; }
      else { if (Math.hypot(x - m.x, z - m.z) > moveBudget(m) + 1e-6) continue; if (alive(other(m.side)).some(e => hasCZ(e) && Math.hypot(x - e.x, z - e.z) - e.r - m.r < 1)) continue; }
      got = { m, x, z, k }; break;
    }
    if (got) taken.push({ x: got.x, z: got.z, r: m.r });
    plan.push(got || { m, x: m.x, z: m.z, k: 0 });
  }
  return plan;
}
function groupDeploy(px, pz) {
  const s = selM(); if (!s || !group.has(s.id)) return;
  const mem = groupList(), [cx, cz] = gCen(), dx = px - cx, dz = pz - cz, ids = new Set(mem.map(m => m.id));
  const fits = k => mem.every((m, i) => {
    const x = m.x + dx * k, z = m.z + dz * k;
    if (!inZone(m.side, x, z, m.r) || terrainBlock(x, z, m.r)) return false;
    if (mem.some((o, j) => j < i && Math.hypot(o.x + dx * k - x, o.z + dz * k - z) < o.r + m.r - .02)) return false;
    const bl = blockedAt(x, z, m); if (!bl) return true;
    return bl === 'another model' && !G.models.some(o => o.alive && !ids.has(o.id) && Math.hypot(x - o.x, z - o.z) < o.r + m.r - .02);
  });
  const k = [1, .9, .8, .7, .6, .5, .4, .3, .2].find(fits);
  if (!k) return flash(`The group does not fit there: keep it inside your deployment zone (${zoneDepth()}″) and clear of terrain.`);
  const g = ++grpSeq;
  for (const m of mem) { undo.push({ deploy: 1, id: m.id, x: m.x, z: m.z, clean: 1, grp: g }); m.x += dx * k; m.z += dz * k; snap(m); }
  G.ver++;
  flash(k < 1 ? `Group placed as far as it fits (${Math.round(k * 100)}%).` : `Group of ${mem.length} placed.`);
  afterAction();
}
async function groupMove(px, pz) {
  const s = selM(); if (!s || !group.has(s.id)) return;
  undoGrp = ++grpSeq;
  const [cx, cz] = gCen(), dx = px - cx, dz = pz - cz, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const mem = groupList().sort((a, b) => (b.x * ux + b.z * uz) - (a.x * ux + a.z * uz));
  let full = 0, part = 0, none = 0;
  for (const m of mem) {
    if (!groupable(m)) { none++; continue; }
    let done = false;
    for (const k of [1, .85, .7, .55, .4, .25]) {
      const x = m.x + dx * k, z = m.z + dz * k;
      if (Math.abs(x) > HALF - m.r || Math.abs(z) > HALF - m.r || endBlocked(m, x, z) || endTether(m, x, z)) continue;
      const p = findPath(m, x, z, 'move'); if (p.err || p.cost > moveBudget(m) + 1e-6) continue;
      if (await doMove(m, x, z, false, true)) { k === 1 ? full++ : part++; done = true; }
      break;
    }
    if (!done) none++;
  }
  undoGrp = null; clearGroup(); groupMode = false;
  flash(`Group move: ${full + part} moved${part ? ` (${part} not the whole way: as far as they could)` : ''}${none ? `, ${none} could not move` : ''}.`);
  afterAction();
}
function snapTarget(s, pt) {
  if (!pt) return null;
  const gapTo = o => Math.hypot(pt.x - o.x, pt.z - o.z) - o.r - s.r;
  const e = s.st.atDouble == null && !s.prone ? foesOf(s.side).filter(o => gapTo(o) < .9).sort((a, b) => gapTo(a) - gapTo(b))[0] : null;
  const f = canSpear(s) ? alive(s.side).filter(o => o !== s && engaged(o) && gapTo(o) < .7).sort((a, b) => gapTo(a) - gapTo(b))[0] : null;
  if (f && (!e || gapTo(f) <= gapTo(e))) return { kind: 'support', o: f };
  if (e) return { kind: 'charge', o: e };
  return null;
}
async function standUp(m, forAI) {
  if (m.paralysed) return flash(`${nm(m)} is Paralysed and cannot stand up.`);
  if (canActivate(m, forAI) && G.cur !== m.id) return flash(canActivate(m, forAI));
  if (!m.prone) return;
  if (m.st.stunned) return flash(`${nm(m)} was stunned by the Frying Pan and cannot Move this turn.`);
  if (!await beginActivation(m)) return;
  m.prone = 0; m.st.stood = 1; setProne(m); G.ver++; log(`${nm(m)} stands up.`, m.side);
  if (m.st.moved) finishActivation(m);   // after a Crawl, standing up is all the Moving he can do (p.18)
  afterAction();
}
async function endSideActivation() {
  if (G.cur != null) finishActivation(G.models[G.cur]);
  const s = G.active;
  if (G.sides[s].broken) for (const m of alive(s)) {
    if (m.st.act || engaged(m) || m.fx.transfix || m.st.knocked || m.on != null || flag(m, 'warBeast')) continue;
    if (G.mv.sub === 'heroic' && m.st.withMe !== G.mv.hero) continue;
    await beginActivation(m); finishActivation(m);
  }
  for (const m of alive(s)) if (!m.st.act && !(G.mv.sub === 'heroic' && m.st.withMe !== G.mv.hero)) m.st.act = 2;
}
async function nextMove() {
  if (G.placeW) return flash('First place the models that are arriving.');
  // Mindless Killers: a Reaver that was left standing Activates all the same, and tests
  for (const m of alive(G.active).filter(m => mindlessTest(m) && !m.st.act && !canActivate(m, true))) {
    if (!m.alive || m.st.act) continue;
    await beginActivation(m);
    if (berserkTarget(m) && !isAI(m.side)) { setSelFor(m.side, m.id); return refresh(); }
  }
  // Berserk: Beorn the Bear may not simply be left standing (or skipped) while he can charge; he must Activate and charge
  for (const m of alive(G.active).filter(m => m.st.act !== 2 && (G.cur === m.id || !canActivate(m, true)) && berserkTarget(m))) {
    if (!isAI(m.side)) { setSelFor(m.side, m.id); return flash(`${nm(m)} ${bzWhy(m)}: he can charge an enemy, so he must charge before the Move Phase goes on.`); }
    await doCharge(m, berserkTarget(m), true); finishActivation(m);
  }
  // a War Beast must Trample if it is able to
  for (const b of alive(G.active).filter(b => flag(b, 'warBeast') && !b.st.moved && b.st.act !== 2 && (G.mv.sub !== 'heroic' || b.st.withMe === G.mv.hero) && (G.cur === b.id || !canActivate(b, true)))) {
    if (!isAI(b.side)) { setSelFor(b.side, b.id); return flash(`${nm(b)} must Trample: click a spot or an enemy to point it, then it moves its full Move.`); }
    const t = window.AI && AI.trampleTo ? AI.trampleTo(b) : null, foe = alive(other(b.side)).filter(o => o.on == null).sort((a, c) => cdist(a, b) - cdist(c, b))[0];
    const p = t || foe || { x: b.x + Math.sin(b.rot), z: b.z + Math.cos(b.rot) };
    await doTrample(b, p.x, p.z, { forAI: true, quiet: true });
  }
  await endSideActivation(); letGoMad(true);
  if (G.mv.sub === 'heroic') {
    const h = G.models[G.mv.hero];
    for (const o of alive(h.side)) if (o.st.withMe === h.id || o === h) o.st.act = 2; // the Hero and his With Me group cannot Activate again this phase
    if (G.mv.queue.length) { nextHeroicMover(); return refresh(); }
    G.mv.sub = 'normal'; G.active = G.priority; G.cur = null; await lookToTheSun(G.active); await stampedes(G.active); await aiEngines(G.active); return refresh();
  }
  await mercenaryAmbush(G.active);
  if (G.active === G.priority) { G.active = other(G.priority); G.cur = null; await lookToTheSun(G.active); await stampedes(G.active); await aiEngines(G.active); return refresh(); }
  await moveGreatEye();
  await startShootPhase();
}

/* ---------- magic ---------- */
const voiceLeft = () => G.sides.evil.key === 'WH' && ['lightning', 'gale', 'thunder'].some(k => !G.sides.evil.voice[k]);
function castable(m, forAI) {
  if (!U(m).powers || G.phase !== 'move' || m.side !== G.active) return '';
  if (m.st.cast) return 'has already used a power';
  if (m.prone) return 'is Prone';
  // Rules Manual p.114: a Flying model must land to Cast, so it cannot Cast while it is above other models
  if (flag(m, 'fly') && alive().some(o => o !== m && !o.engine && Math.hypot(o.x - m.x, o.z - m.z) < m.r + o.r - .01)) return 'is above other models: it must land before it Casts';
  if (canActivate(m, forAI) && G.cur !== m.id) return canActivate(m, forAI);
  if (will(m) < 1 && !(m.uid === 'saruman' && voiceLeft())) return 'no Will left';
  if (castWill(m) < 1) return 'cannot use its last Will point (Will of Evil)';
  return 'ok';
}
async function castMenu(m) {
  if (castable(m) !== 'ok') return flash(castable(m));
  const items = U(m).powers.filter(([k]) => k !== 'staffbroken' || alive(other(m.side)).some(o => o.staff));
  const voice = m.uid === 'saruman' && G.sides.evil.key === 'WH' ? [['lightning', 'Conjure Lightning'], ['gale', 'Summon Gale'], ['thunder', 'Call Thunder']].filter(([k]) => !G.sides.evil.voice[k]) : [];
  const r = await ask(`<h3>Cast – ${esc(nm(m))}</h3><p>Will: ${m.W}${m.freeW ? ` + ${m.freeW} free` : ''}${m.fx.hchannel ? ' · Heroic Channelling: the roll counts as a 6' : ''}</p>
    <div class="choice">${items.map(([k, rng, cv]) => `<label><input type="radio" name="pw" value="${k}"> <span><b>${POWERS[k].naam}</b> · ${rng ? rng + '″' : 'self'} · ${cv}+<br><small>${esc(POWERS[k].tekst)}</small></span></label>`).join('')}
    ${voice.map(([k, n]) => `<label><input type="radio" name="pw" value="voice_${k}"> <span><b>${n}</b> · Voice of Saruman (once per game, no Will)</span></label>`).join('')}</div>
    <label class="ch">Will dice <select name="nd">${Array.from({ length: Math.max(1, castWill(m)) }, (_, i) => `<option>${i + 1}</option>`).join('')}</select></label>
    <div class="btnrow"><button class="seal" data-v="ok">Continue</button><button data-v="x">Cancel</button></div>`, m.side);
  if (r.v !== 'ok') return;
  const chosen = document.querySelector('#box input[name=pw]:checked'), key = chosen ? chosen.value : null;
  if (!key) return flash('Choose a power.');
  if (!key.startsWith('voice_') && will(m) < 1) return flash('No Will left to cast.');
  if (!await beginActivation(m)) return;
  if (key.startsWith('voice_')) return voiceStart(m, key.slice(6));
  const [, rng, cv] = items.find(([k]) => k === key), P = POWERS[key], nd = Math.min(+r.vals.nd || 1, castWill(m));
  if (P.self) return castResolve(m, key, cv, nd, m);
  G.pick = { caster: m.id, key, rng, cv, nd, friend: !!P.friend };
  refresh();
}
const DAMAGE_POWERS = ['blackdart', 'blast', 'flameburst', 'collapse', 'banish'];   // aimed at one model and able to Wound it
/* Protection of the Valar: the enemies of the protected model cannot choose it as the target of a power or a special rule */
const warded = (t, side) => t.side !== side && G.powers.some(p => p.key === 'protection' && p.target === t.id);
function canTarget(c, key, t) {
  const P = POWERS[key], pw = U(c).powers.find(p => p[0] === key); if (!pw) return 'unknown power';
  if (P.self) return t === c ? '' : 'self only';
  if (t.ringOn && t.side !== c.side && !flag(c, 'willOfEvil')) return 'invisible';
  if (warded(t, c.side)) return 'protected by the Valar';
  if (P.friend ? t.side !== c.side : t.side === c.side) return P.friend ? 'choose a friend' : 'choose an enemy';
  if (ownFriend(c.side, t) && DAMAGE_POWERS.includes(key)) return 'still a friend (Broken Mind)';
  if (P.staff && !t.staff) return 'no Staff of Power';
  if (P.spirit && !kwHas(t, 'Spirit')) return 'not a Spirit';
  if (P.cav && !isCav(t)) return 'not a Cavalry model';
  if (P.beast && !kwHas(t, 'Beast')) return 'not a Beast';
  if (key === 'collapse' && !inRuins(t)) return 'not in a ruin or among rocks';
  if (key === 'renew' && t.w >= t.wMax && !(isCav(t) && t.mount.w < MOUNTS[t.mount.key].w)) return 'has lost no Wounds';
  if ((key === 'compel' || key === 'winds') && flag(t, 'immovable')) return 'cannot be moved (Immovable Object)';
  if (t.engine && !['blackdart', 'blast', 'flameburst', 'collapse'].includes(key)) return 'a Siege Engine ignores every power that does no damage';
  if (key === 'transfix' && flag(t, 'warBeast')) return 'a War Beast is immune to powers that stop it Activating (target its Commander instead)';
  if (edge(c, t) > pw[1]) return `out of range (${pw[1]}″)`;
  if (t !== c && !canSee(c, t) && !(c.uid === 'saruman' && alive('evil').some(k => k.uid === 'crebain' && canSee(k, t)))) return 'no line of sight';
  return '';
}
async function castResolve(m, key, cv, nd, tgt) {
  busy = true; G.pick = null;
  const groups = [], P = POWERS[key];
  let dice, ok;
  nd = Math.max(1, Math.min(nd, castWill(m)));
  spendWill(m, nd);
  if (m.fx.hchannel) { m.fx.hchannel = 0; dice = [6]; ok = true; groups.push({ label: `${P.naam} – Heroic Channelling`, side: m.side, dice, ok: true, res: 'counts as 6' }); }
  else {
    dice = Array.from({ length: nd }, d6);
    if (Math.max(...dice) < cv && flag(m, 'whiteWizard') && armyOf(m) === 'MOTW') { const i = dice.indexOf(Math.min(...dice)); dice[i] = d6(); groups.push({ label: 'The White Wizard: one dice re-rolled', side: m.side, dice: [dice[i]] }); }
    let best = Math.max(...dice);
    if (best === 6 && flag(m, 'powersOfNature')) m.st.nature = nd;
    if (best < cv) { const nb = await askMight(m, best, cv, 'Casting Test'); if (nb !== best) { dice[dice.indexOf(best)] = nb; best = nb; } }
    ok = best >= cv;
    groups.push({ label: `${P.naam} (${cv}+)`, side: m.side, dice, ok, res: ok ? 'cast' : 'failed' });
  }
  m.st.cast = 1;
  if (ok) for (const u of alive().filter(u => u !== m && u.fx.arcana && edge(u, m) <= 6 && u.W < (U(u).mwf || [0, 0])[1])) { u.W++; log(`Arcana Leech: ${nm(u)} feeds on the magic and regains a Will point.`, u.side); }
  if (!ok) { m.st.nature = 0; log(`${nm(m)} tries ${P.naam}, but fails.`, m.side); tray('Magic', groups); busy = false; return afterCast(m); }
  if (P.enemy && tgt !== m) {
    const res = await resist(m, tgt, Math.max(...dice), groups, key);
    if (res) { if (m.st.nature) { m.W += m.st.nature; m.st.nature = 0; log(`${nm(m)} regains the Will through the Powers of Nature.`, m.side); } log(`${nm(tgt)} resists ${P.naam}.`, tgt.side); tray('Magic', groups); busy = false; return afterCast(m); }
  }
  // Rules Manual p.116: a power that targets all models in range may be Resisted by one of its targets; if it is resisted, none is affected
  if (key === 'bruinen' || key === 'naturesWrath') {
    const cands = alive(other(m.side)).filter(o => edge(o, m) <= 3), byWill = cands.slice().sort((a, b) => will(b) - will(a));
    let first = byWill[0] || null;
    if (first && cands.length > 1 && !isAI(other(m.side))) { const r = await ask(`<h3>${esc(P.naam)}</h3><p>One model of your army may Resist (if it passes, the whole Wrath has no effect). Choose which one.</p><div class="btnrow">${cands.map((o, i) => `<button ${i ? '' : 'class="seal"'} data-v="${i}">${esc(nm(o))} (${will(o)} Will)</button>`).join('')}</div>`, other(m.side)); first = cands[+r.v] || first; }
    if (first && await resist(m, first, Math.max(...dice), groups, key)) { if (m.st.nature) { m.W += m.st.nature; m.st.nature = 0; } log(`${nm(first)} resists ${P.naam}.`, first.side); tray('Magic', groups); busy = false; return afterCast(m); } }
  await applyPower(m, key, tgt, groups);
  if (m.st.nature) { m.W += m.st.nature; log(`${nm(m)} draws on the Powers of Nature and regains ${m.st.nature} Will.`, m.side); m.st.nature = 0; }
  tray('Magic', groups); busy = false;
  if (G.compel && isAI(m.side) && window.AI) { const d = AI.compelTarget(G.models[G.compel.target]); if (d) await doCompel(d.x, d.z); else G.compel = null; }
  afterCast(m);
}
function afterCast(m) { if (m.st.moved) finishActivation(m); afterAction(); }
async function resist(caster, t, best, groups, key) {
  let free = 0;
  if (flag(t, 'resistMagic')) free++;
  if (armyOf(t) === 'BF' || G.powers.some(p => p.key === 'fortify' && p.target === t.id)) free++;   // Blessing of Galadriel counts as Fortify Spirit
  if (alive(t.side).some(o => o.fx.hresolve && edge(o, t) <= 6 && heroicFor(o, t))) free++;
  let paid = 0;
  if (isHero(t) && will(t) > 0) {
    if (isAI(t.side)) paid = window.AI ? Math.min(will(t), AI.resist(t, caster, key, best, free)) : 0;
    else {
      const r = await ask(`<h3>Resist?</h3><p>${esc(nm(caster))} casts <b>${esc(POWERS[key].naam)}</b> on ${esc(nm(t))}, highest dice <b>${best}</b>. To resist, a dice must score ${best} or more.</p>
        <p>${free ? `${free} free dice. ` : ''}How much Will (${will(t)} left) does ${esc(SIDE[t.side].naam)} spend?</p>
        <div class="btnrow">${Array.from({ length: will(t) + 1 }, (_, i) => `<button ${i ? '' : 'class="seal"'} data-v="${i}">${i} Will</button>`).join('')}</div>`, t.side);
      paid = +r.v;
    }
  }
  if (!paid && !free) return flag(t, 'barahir') ? barahir(t, groups) : false;
  spendWill(t, paid);
  const dec = caster.uid === 'saruman' && G.sides.evil.deceit === t.id ? 1 : 0;
  const dice = Array.from({ length: paid + free }, d6);
  const mod = dice.map(v => v === 6 ? 6 : Math.max(1, v - dec));
  let top = Math.max(...mod);
  dice.forEach((v, i) => { if (i < paid && v === 6) t.W++; });
  if (top < best) top = await askMight(t, top, best, 'Resist Test');
  const ok = top >= best;
  groups.push({ label: `Resist ${nm(t)}${dec ? ' (Saruman’s Deceit -1)' : ''}`, side: t.side, dice: mod, ok, res: ok ? 'resisted' : 'failed' });
  if (!ok && flag(t, 'barahir')) return barahir(t, groups);
  return ok;
}
function barahir(t, groups) { const r = d6(); groups.push({ label: 'Ring of Barahir', side: t.side, dice: [r], ok: r === 6, res: r === 6 ? 'unaffected' : '' }); return r === 6; }
async function applyPower(m, key, t, groups) {
  const P = POWERS[key];
  if (t && t !== m) t.st.powered = 1;   // (a model affected by a power cannot disable a Siege Engine that turn)
  log(`${nm(m)} casts ${P.naam}${t !== m ? ' on ' + nm(t) : ''}.`, m.side);
  switch (key) {
    case 'blinding': G.powers.push({ caster: m.id, key, dur: 't' }); break;
    case 'terrifying': case 'dismay': G.powers.push({ caster: m.id, key, dur: 'e' }); break;
    case 'fortify': G.powers.push({ caster: m.id, key, dur: 'e', target: t.id }); break;
    case 'protection': G.powers.push({ caster: m.id, key, dur: 't', target: t.id }); break;
    case 'transfix': t.fx.transfix = 1; if (G.cur === t.id) G.cur = null; break;
    case 'strengthen': { const wMax = (U(t).mwf || [0, 0])[1]; if (t.W < wMax) t.W++; break; }   // regains a Will point spent: never above its maximum
    case 'curse': {   // a Cavalry target: the caster chooses the rider or the Mount
      const part = await riderOrMount(m, t, P.naam, () => (!(t.F > 0) && t.mount.F > 0 ? 'mount' : 'rider'));
      const v = part === 'mount' ? t.mount : t;
      if (v.F > 0) v.F--;
      break;
    }
    case 'foil': {   // one Exhaustion power the target cast ends; the caster's side picks which if there are several
      const mine = G.powers.filter(p => p.caster === t.id && p.dur === 'e');
      let pick = mine[0] || null;
      if (mine.length > 1 && !isAI(m.side)) { const r = await ask(`<h3>Foil Magic</h3><p>Which lasting power of ${esc(nm(t))} ends?</p><div class="btnrow col">${mine.map((p, i) => `<button data-v="${i}">${esc(POWERS[p.key].naam)}</button>`).join('')}</div>`, m.side); pick = mine[+r.v] || mine[0]; }
      if (pick) { G.powers = G.powers.filter(p => p !== pick); log(`The lasting power ${POWERS[pick.key].naam} is broken.`, m.side); } else log('There was no lasting power to break.', m.side);
      break;
    }
    case 'staffbroken': t.staff = 0; t.freeW = 0; log(`The staff of ${nm(t)} shatters.`, m.side); break;
    case 'flameburst': { if (flag(t, 'fireImmune')) { groups.push({ label: `${nm(t)}: immune to fire`, side: t.side, dice: [] }); break; } const cav = isCav(t); await woundRoll({ src: m, str: 6, tgt: t, groups, label: 'Flameburst S6' }); if (cav && t.alive && isCav(t)) await woundRoll({ src: m, str: 6, tgt: t, part: 'mount', groups, label: 'Flameburst S6 → mount' }); break; }
    case 'blast': {
      await woundRoll({ src: m, str: 5, tgt: t, groups, label: 'Sorcerous Blast S5' });
      if (t.alive) await knockOver(t, groups, m);
      if (engaged(t)) for (const o of G.models.filter(o => o.alive && o !== t && touching(o, t))) if (S(o).s <= 5) knockDown(o);
      break;
    }
    case 'fury_orc': case 'fury_uruk': case 'fury_moria': case 'fury_beast': case 'fury_spider': case 'fury_mordor': case 'fury_east': G.powers.push({ caster: m.id, key, dur: 'e' }); break;
    case 'instill': G.powers.push({ caster: m.id, key, dur: 't' }); log('Enemies within 6″ are Fearful this turn: they must pass a Courage Test to charge.', m.side); break;
    case 'collapse': await woundRoll({ src: m, str: 7, tgt: t, groups, label: 'Collapse Rocks S7' }); if (t.alive) await knockOver(t, groups, m); break;
    case 'tremor': await tremorLine(m, groups); break;
    case 'bladewrath': t.fx.bladewrath = 1; break;
    case 'enchant': t.fx.enchant = 1; break;
    case 'blessing': { const f0 = t.F0 != null ? t.F0 : (U(t).mwf || [0, 0, 0])[2]; if (t.F < f0) { t.F++; log(`${nm(t)} regains a Fate point.`, m.side); } else log(`${nm(t)} has spent no Fate yet.`, m.side); break; }
    case 'fog': G.powers.push({ caster: m.id, key, dur: 'e' }); break;
    case 'vines': {   // the caster places the Vine Marker wholly within 3″ of themselves (the caster chooses the spot)
      const sp = isAI(m.side) ? vineSpotFor(m) : await askVineSpot(m);
      G.powers.push({ caster: m.id, key, dur: 't', x: sp.x, z: sp.z }); log('Vines writhe up from the ground: enemies within 3″ of them move as through Difficult Terrain.', m.side); break;
    }
    case 'winds': {
      const n = d3() + 3, L = Math.hypot(t.x - m.x, t.z - m.z) || 1, dx = (t.x - m.x) / L, dz = (t.z - m.z) / L;
      groups.push({ label: 'Call Winds: D3+3″', side: m.side, dice: [n - 3], ok: true, res: `${n}″` });
      const x0 = t.x, z0 = t.z; let go = 0;
      for (let k = 1; k <= n * 10; k++) { const x = x0 + dx * k / 10, z = z0 + dz * k / 10; if (Math.abs(x) > HALF - t.r || Math.abs(z) > HALF - t.r) break; const b = blockedAt(x, z, t); if (b) break; go = k / 10; }
      t.x = x0 + dx * go; t.z = z0 + dz * go; animPath(t, [[x0, z0], [t.x, t.z]]);
      log(`${nm(t)} is blown ${fmt(go)} back by the wind and falls.`, m.side);
      if (!t.prone) knockDown(t); break;
    }
    case 'enrage': t.fx.enrage = 1; break;
    case 'renew': {   // a Cavalry target: the caster chooses the rider or the Mount
      const part = await riderOrMount(m, t, P.naam, () => (t.w < t.wMax ? 'rider' : 'mount'));
      if (part === 'mount') { const mx = MOUNTS[t.mount.key].w; if (t.mount.w < mx) { t.mount.w++; log(`The ${MOUNTS[t.mount.key].naam} of ${nm(t)} is healed: ${t.mount.w} Wound${t.mount.w > 1 ? 's' : ''}.`, m.side); } }
      else if (t.w < t.wMax) { t.w++; log(`${nm(t)} is healed: ${t.w} Wound${t.w > 1 ? 's' : ''}.`, m.side); }
      break;
    }
    case 'naturesWrath': {
      const hit = alive(other(m.side)).filter(o => edge(o, m) <= 3);
      for (const o of hit) if (o.alive) await knockOver(o, groups, m);   // Cavalry: Knocked Flying
      log(hit.length ? `Nature’s Wrath throws ${hit.length} enem${hit.length === 1 ? 'y' : 'ies'} to the ground.` : 'Nature’s Wrath finds no enemy within 3″.', m.side); break;
    }
    case 'bruinen': {
      const hit = alive(other(m.side)).filter(o => edge(o, m) <= 3);
      if (!hit.length) { log('The waters rise, but no enemy stands within 3″.', m.side); break; }
      for (const o of hit) {
        const wet = AREAS.some(a => a.kind === 'water' && Math.hypot(o.x - a.x, o.z - a.z) < a.r);   // in a water feature: a Strength 8 hit instead
        await woundRoll({ src: m, str: wet ? 8 : 2, tgt: o, groups, label: `Wrath of Bruinen S${wet ? 8 : 2} → ${nm(o)}`, noMight: 1 });
        if (!o.alive) continue;
        await knockOver(o, groups, m);   // Cavalry count as Knocked Flying: the rider also suffers a Strength 3 hit
      }
      log(`The Wrath of Bruinen throws down ${hit.length} enem${hit.length === 1 ? 'y' : 'ies'}.`, m.side); break;
    }
    case 'compel': G.compel = { caster: m.id, target: t.id }; if (!isAI(m.side)) flash(`Click where ${nm(t)} must go (max ${fmt(Math.ceil(S(t).mv / 2))}).`); break;
    case 'banish': { const part = await riderOrMount(m, t, P.naam, () => 'rider'); log(`${nm(t)}${part === 'mount' ? '’s ' + MOUNTS[t.mount.key].naam : ''} is struck by the power of Banishment.`, m.side); await wound(t, part, m, groups); break; }
    case 'drain': {
      // a Cavalry model tests with the rider's Courage, so a drained Mount only matters once it is on its own
      const part = await riderOrMount(m, t, P.naam, () => 'rider');
      if (part === 'mount') { t.mount.drained = (t.mount.drained || 0) + 1; log(`${nm(t)}’s ${MOUNTS[t.mount.key].naam} has its Courage drained.`, m.side); }
      else { t.drained = (t.drained || 0) + 1; log(`${nm(t)}’s Courage is drained: now ${S(t).c}+ for the rest of the battle.`, m.side); }
      break;
    }
    case 'blackdart': { const part = await riderOrMount(m, t, P.naam, () => easier(6, t)); await woundRoll({ src: m, str: 6, tgt: t, part, groups, label: `Black Dart S6 → ${part === 'mount' ? MOUNTS[t.mount.key].naam : nm(t)}` }); break; }
    case 'wither': {
      const part = await riderOrMount(m, t, P.naam, () => MOUNTS[t.mount.key].s - (t.mount.withered || 0) > U(t).stats[3] - (t.withered || 0) ? 'mount' : 'rider');
      if (part === 'mount') {
        t.mount.withered = (t.mount.withered || 0) + 1; const left = MOUNTS[t.mount.key].s - t.mount.withered;
        log(`${nm(t)}’s ${MOUNTS[t.mount.key].naam} withers: Strength ${left}.`, m.side);
        if (left <= 0) { t.mount.w = 0; t.mount.alive = 0; log(`${nm(t)}’s ${MOUNTS[t.mount.key].naam} withers away and dies.`, m.side); await thrown(t, groups); }
      } else {
        t.withered = (t.withered || 0) + 1; const left = U(t).stats[3] - t.withered;
        log(`${nm(t)} withers: Strength ${left}.`, m.side);
        if (left <= 0) { if (m.side !== t.side) m.kills++; kill(t, 'withers away (Strength 0)'); }
      }
      break;
    }
    case 'aura': G.powers.push({ caster: m.id, key, dur: 'e' }); log('Aura of Command: the caster and friends within 6″ pass every Courage Test.', m.side); break;
    case 'panic': {
      if (!isCav(t)) break;
      const mk = MOUNTS[t.mount.key];
      log(`${nm(t)}’s ${mk.naam} panics and flees the battle; the rider is Knocked Flying.`, m.side);
      t.mount.alive = 0; t.mount = null; sizeModel(t); refigure(t);
      groups.push({ label: `Panic Steed: ${nm(t)}`, side: m.side, dice: [], ok: true, res: 'Knocked Flying' });
      t.prone = 1; t.st.knocked = 1; setProne(t);
      await woundRoll({ str: 3, tgt: t, groups, label: 'Knocked Flying S3' });
      break;
    }
  }
  if (t && t !== m && t.side !== m.side) t.st.hexed = 1;
  G.ver++;
}
/* powers that ask the caster to choose the rider or the Mount of a Cavalry target */
async function riderOrMount(c, t, label, pref) {
  if (!isCav(t)) return 'rider';
  if (isAI(c.side)) return pref();
  const r = await ask(`<h3>${esc(label)}</h3><p>${esc(nm(t))} is a Cavalry model: which part is the target?</p><div class="btnrow"><button class="seal" data-v="rider">The rider</button><button data-v="mount">The ${esc(MOUNTS[t.mount.key].naam)}</button></div>`, c.side);
  return r.v === 'mount' ? 'mount' : 'rider';
}
/* Writhing Vines: the caster's player clicks where the 25mm Vine Marker goes, wholly within 3″ of the caster */
function askVineSpot(c) {
  return new Promise(res => { G.vinePick = { caster: c.id, res }; refresh(); flash(`Click where the Vine Marker goes: within 3″ of ${nm(c)}.`); });
}
function clickVine(pt) {
  const c = G.models[G.vinePick.caster];
  if (Math.hypot(pt.x - c.x, pt.z - c.z) > 3) return flash('Too far: the Vine Marker must lie within 3″ of the caster.');
  const res = G.vinePick.res; G.vinePick = null; refresh(); res({ x: pt.x, z: pt.z });
}
/* the NPC's Vine Marker: 2.5″ ahead of the caster, toward the enemies nearby (the nearer ones weigh more) */
function vineSpotFor(c) {
  let dx = 0, dz = 0;
  for (const f of alive(other(c.side))) { const d = Math.hypot(f.x - c.x, f.z - c.z); if (d > 12 || d < 1e-6) continue; dx += (f.x - c.x) / d; dz += (f.z - c.z) / d; }
  const a = Math.hypot(dx, dz) > 1e-6 ? Math.atan2(dx, dz) : (c.rot || 0);
  return { x: c.x + Math.sin(a) * 2.5, z: c.z + Math.cos(a) * 2.5 };
}
function knockDown(o) {
  if (flag(o, 'immovable')) { log(`${nm(o)} is an Immovable Object and stays on his feet.`, o.side); return; }
  // Unyielding Combat Stance: on a 4+ it keeps its footing (a rider is still parted from his horse, landing on his feet)
  if (flag(o, 'unyielding')) { const r = d6(); if (r >= 4) {
    if (isCav(o)) { o.mount.alive = 0; o.mount = null; sizeModel(o); refigure(o); log(`Unyielding Combat Stance (${r}): ${nm(o)} is parted from his horse but lands on his feet.`, o.side); }
    else log(`Unyielding Combat Stance (${r}): ${nm(o)} keeps his footing.`, o.side);
    G.ver++; return; }
    log(`Unyielding Combat Stance (${r}): ${nm(o)} is knocked down after all.`, o.side); }
  if (isCav(o)) { o.prone = 1; o.st.thrownDue = 1; setProne(o); log(`${nm(o)} is knocked out of the saddle (Thrown Rider roll due).`, o.side); G.ver++; return; }
  o.prone = 1; setProne(o); G.ver++;
}
async function doCompel(x, z) {
  const c = G.compel, t = G.models[c.target], p = findPath(t, x, z, c.full ? 'move' : 'charge'), half = c.full === 3 ? moveBudget(t) : c.full ? S(t).mv : Math.ceil(S(t).mv / 2);
  if (p.err) return flash('Cannot go there: ' + p.err);
  if (p.cost > half + 1e-6) return flash(`Too far: ${fmt(p.cost)} of ${fmt(half)}.`);
  if (c.full === 3) { if (await doMove(t, x, z, true, true)) { G.compel = null; refresh(); c.done(); } return; }
  if (c.full && alive(other(t.side)).some(o => hasCZ(o) && edge(o, { x, z, r: t.r }) <= 1 + 1e-6)) return flash(c.full === 2 ? 'A move into a Control Zone must be a charge.' : 'The Madrigal cannot lead it into an enemy Control Zone.');
  if (engaged(t)) { G.compel = null; return flash('A model in combat cannot be led away.'); }
  t.x = x; t.z = z; t.st.compelled = 1; if (c.full === 1) { t.st.moved = p.cost; t.st.act = 2; } if (c.full === 2) t.st.moved = p.cost || .001; G.ver++;
  animPath(t, p.pts); log(`${nm(t)} is moved by ${c.full === 2 ? 'the Temptation of Sauron' : c.full ? 'the Eldamar Madrigal' : 'Compel'}.`, G.models[c.caster].side);
  G.compel = null;
  if (c.done) { c.done(); refresh(); } else afterAction();
}
async function voiceStart(m, k) {
  const sd = G.sides.evil; m.st.cast = 1;
  if (k === 'gale') { sd.voice.gale = 1; G.fx.gale = 'good'; log('Saruman summons a gale: the enemy halves its Move this turn.', 'evil'); G.ver++; return afterCast(m); }
  if (k === 'thunder') { sd.voice.thunder = 1; G.fx.thunder = 'good'; log('Thunder rolls over the field: the enemy is Fearful this turn.', 'evil'); return afterCast(m); }
  G.lightning = { caster: m.id };
  if (isAI('evil') && window.AI) { const p = AI.lightningPoint(); if (p) return doLightning(p); G.lightning = null; sd.voice.lightning = 0; return afterCast(m); }
  flash('Choose a point at least 12″ from every friendly model.'); refresh();
}
async function doLightning(pt) {
  const m = G.models[G.lightning.caster];
  const near = alive('evil').find(o => Math.hypot(o.x - pt.x, o.z - pt.z) - o.r < 12);
  if (near) return flash(`Too close to ${nm(near)}.`);
  busy = true; G.lightning = null; G.sides.evil.voice.lightning = 1;
  const groups = [];
  log('Saruman calls down the lightning.', 'evil'); boltFx(pt);
  const struck = alive().filter(o => Math.hypot(o.x - pt.x, o.z - pt.z) - o.r <= 2);
  log(struck.length ? `The lightning strikes ${struck.length} model${struck.length > 1 ? 's' : ''} (Strength 6 hit each): ${struck.map(nm).join(', ')}.` : 'The lightning strikes nobody.', 'evil');
  for (const o of struck) {
    o.st.hexed = 1;
    await woundRoll({ src: m, str: 6, tgt: o, groups, label: `Lightning → ${nm(o)}`, noMight: 1 });
    if (isCav(o) && o.alive) await woundRoll({ str: 6, tgt: o, part: 'mount', groups, label: `Lightning → ${MOUNTS[o.mount.key].naam}` });
  }
  if (struck.length) { const dead = struck.filter(o => !o.alive); log(`Lightning: ${dead.length ? dead.length + ' slain (' + dead.map(nm).join(', ') + ')' : 'nobody slain'}${struck.length - dead.length ? ', ' + (struck.length - dead.length) + ' survive' : ''}.`, 'evil'); }
  tray('Conjure Lightning', groups); busy = false; afterCast(m);
}
function boltFx(pt) {
  const geo = new THREE.CylinderGeometry(.08, .3, 30, 6), mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xdfeaff, transparent: true, opacity: .95 }));
  mesh.position.set(pt.x, 15, pt.z); scene.add(mesh); tween(600, k => { mesh.material.opacity = 1 - k; }, () => { scene.remove(mesh); geo.dispose(); });
}

/* ---------- shoot phase ---------- */
async function startShootPhase() {
  for (const m of G.models) if (m.st.walked && !m.st.moved) m.st.moved = m.st.walked;
  G.dismount = null; G.phase = 'shoot'; G.cur = null; refresh();
  for (const m of G.models) m.st.mvdMove = !!m.st.moved; // for Defensive Stance: who moved in this Move Phase
  const dec = await declareHeroics('shoot');
  for (const [id, h] of Object.entries(dec)) if (h === 'Heroic Accuracy') G.models[id].fx.haccuracy = 1;
  await andFlame();
  for (const m of alive().filter(m => flag(m, 'tentacles'))) { m.st.tentN = d6(); tray('Shoot Phase · Grasping Tentacles', [{ label: `${nm(m)}: D6 shots`, side: m.side, dice: [m.st.tentN], ok: true, res: `${m.st.tentN} shot${m.st.tentN > 1 ? 's' : ''}` }]); }
  for (const m of alive().filter(m => flag(m, 'trollChain'))) m.gear.missile = m.st.moved ? 'chain' : 'trollstones';
  const queue = await heroicOrder(Object.entries(dec).filter(([, h]) => h === 'Heroic Shoot').map(([id]) => +id), 'Heroic Shoot');
  G.sh = { sub: queue.length ? 'heroic' : 'normal', queue, hero: null };
  G.active = G.priority;
  if (queue.length) await nextHeroicShooter();
  refresh();
}
/* Heroic Shoot (Rules Manual, Heroic Shoot section): the Hero shoots before everybody else. He may shout Loose!: every friend within 6" may then
   shoot too, in any order and at different targets, but whoever does not cannot shoot later in the phase. */
const looseList = h => alive(h.side).filter(o => o !== h && !o.engine && heroReach(h, o) <= 6 && heroicFor(h, o) && !shootBar(o));
async function nextHeroicShooter() {
  for (;;) {
    if (!G.sh.queue.length) { G.sh.sub = 'normal'; G.sh.hero = null; G.active = G.priority; return; }
    const id = G.sh.queue.shift(), h = G.models[id];
    if (!h.alive || engaged(h) || h.fx.transfix || h.st.knocked) { log(`The Heroic Shoot of ${nm(h)} is lost.`, h.side); continue; }
    G.sh.hero = id; G.active = h.side;
    if (!isAI(h.side)) setSelFor(h.side, id);
    log(`${nm(h)} shoots first thanks to a Heroic Shoot.`, h.side);
    const list = h.ringOn ? [] : looseList(h);   // nobody can heed an Invisible Hero
    let loose = list.length > 0;
    if (loose && isAI(h.side)) loose = window.AI && AI.loose ? AI.loose(h, list) : true;
    else if (loose) loose = (await ask(`<h3>${esc(nm(h).split(',')[0])}: Loose!</h3><p>${list.length} friend${list.length > 1 ? 's' : ''} within 6″ can shoot: ${esc([...new Set(list.map(nm))].join(', '))}. If he shouts Loose!, they shoot now, together with him; whoever does not shoot now cannot shoot later this phase.</p>
      <div class="btnrow"><button class="seal" data-v="y">Loose!</button><button data-v="n">Only he shoots</button></div>`, h.side)).v === 'y';
    if (loose) {
      for (const o of list) { o.st.loosed = id; if (flag(o, 'cunningMind')) await cunningMind(o, 'shoots with a friend’s Heroic Action'); }
      log(`${nm(h)} shouts: Loose! ${list.length} friend${list.length > 1 ? 's' : ''} may shoot with him.`, h.side);
    }
    if (!loose && shootBar(h)) { log(`${nm(h)} has nobody to shoot with him.`, h.side); continue; }
    refresh(); return;
  }
}
/* the Hero and those he called have had their shots */
function endHeroicShoot() {
  const id = G.sh.hero, h = G.models[id]; if (h) h.st.looseDone = 1;
  for (const m of alive()) if (m.st.loosed === id) m.st.looseDone = 1;
}
const shotsAllowed = m => flag(m, 'orcArchers') ? (m.howdah ? m.howdah.w : 0) : m.gob && isCav(m) ? m.gob.bows : flag(m, 'tentacles') ? (m.st.tentN || 0) : flag(m, 'deadlyShot') ? 3 : flag(m, 'expertShot') ? 2 : 1;
function combatOf(m) { return G.models.filter(o => o.alive && o.side !== m.side && touching(o, m)).map(o => o.id).sort().join(','); }
function canShoot(m) {
  if (G.phase !== 'shoot' || m.side !== G.active || !m.alive) return 'not their turn';
  if (m.engine) return G.sh && G.sh.sub === 'heroic' ? 'only the Hero and those he called shoot now' : engineCanShoot(m);
  if (G.sh && G.sh.sub === 'heroic' && m.id !== G.sh.hero && m.st.loosed !== G.sh.hero) return 'only the Hero and those he called shoot now';
  return shootBar(m);
}
/* a model with two missile weapons may change to the other before he shoots or, for thrown ones, before he charges */
const canSwapMissile = m => !!m.gear.missile2 && m.alive && mine(m.side) && m.side === G.active && !m.st.shots && (G.phase === 'shoot' || (G.phase === 'move' && MISSILES[m.gear.missile].thrown && MISSILES[m.gear.missile2].thrown));
/* why a model cannot shoot in this Shoot Phase, whoever's turn it is */
function shootBar(m) {
  if (m.engine) return 'a Siege Engine';
  if (m.st.looseDone) return 'had his chance with the Heroic Shoot';
  const g = m.gear.missile; if (!g) return 'no missile weapon';
  const W = MISSILES[g];
  if ((m.st.shots || 0) >= shotsAllowed(m)) return 'has already shot';
  if (m.prone) return 'is Prone';
  if (m.fx.transfix || m.st.knocked) return 'cannot shoot';
  if (m.st.visage) return 'failed to charge a Visage of Terror';
  if (m.paralysed) return 'is Paralysed';
  const hunt = !!(m.gob && isCav(m)) || !!flag(m, 'orcArchers');   // On the Hunt; the Great Beast's Orc Archers
  if (m.on != null && G.models[m.on] && G.models[m.on].cmd === m.id) return 'commands the War Beast (a Commander never shoots)';
  if (m.on != null && G.models[m.on] && G.models[m.on].st.stampeded) return 'its War Beast stampeded this turn';
  if (m.st.rappelled) return 'climbed down from the Howdah this turn';
  if (engaged(m) && !flag(m, 'deadlyShot') && !flag(m, 'tentacles') && !hunt && !carriesCatapult(m)) return 'is in combat';
  if (m.st.jumped) return 'jumped a wall';
  if (W.stones && m.st.moved) return 'stones only after standing still';
  if (W.still && m.st.moved) return 'a crossbow cannot shoot after moving';
  if (W.bow && !hunt && m.st.moved > S(m).mv / 2 + 1e-6) return 'moved more than half';
  if (flag(m, 'orcArchers') && m.st.stampeded) return 'the Great Beast stampeded this turn';
  return '';
}
function shotInfo(m, e) {
  if (m.engine || carriesCatapult(m)) return siegeInfo(m, e);
  const W = MISSILES[m.gear.missile], l = los(m, e), r = edge(m, e);
  let err = kin(m, e) ? `${nm(e.traitor ? e : m)} is taken for a friend (A Traitor Within)` : ownFriend(m.side, e) ? `${nm(e)} is still a friend (Broken Mind)` : '';
  const eng = engaged(e) && !touching(m, e);
  if (err) ;
  else if (r > W.r) err = `out of range (${W.r}″)`;
  else if (!l.vis) err = 'no line of sight';
  else if (eng && m.side === 'good' && !flag(m, 'pinpoint') && !flag(e, 'colossal')) err = 'Good never shoots into a fight';
  else if (eng && flag(m, 'pinpoint') && (m.st.shots || 0) > 0) err = 'Pinpoint Shot must be his only shot this phase';
  const dx = e.x - m.x, dz = e.z - m.z, L2 = dx * dx + dz * dz;
  // Shooting into a Combat (Rules Manual p.26): no In The Way Test for any model in the same Combat as the target
  // (the special Combat In The Way Test decides who is hit instead)
  const combat = new Set();
  if (eng) { combat.add(e.id); for (const o of alive()) if (o !== e && touching(o, e)) combat.add(o.id); for (const o of alive()) if (!combat.has(o.id) && [...combat].some(id => touching(o, G.models[id]))) combat.add(o.id); }
  // a model is In The Way when its base cuts into the corridor between the shooter and the target
  const L = Math.sqrt(L2) || 1;
  const inway = alive().filter(o => o !== m && o !== e && o.on == null && !(e.on === o.id)).map(o => { const t = ((o.x - m.x) * dx + (o.z - m.z) * dz) / L2; return { o, t, d: Math.hypot(o.x - (m.x + dx * t), o.z - (m.z + dz * t)) }; })
    .filter(q => q.t * L > m.r && (1 - q.t) * L > e.r * .5 && q.t < 1 && q.d < q.o.r + (m.r * (1 - q.t) + e.r * q.t))
    .filter(q => !(q.o.side === m.side && touching(q.o, m) && q.o.r <= m.r && !engaged(q.o)))
    .filter(q => !(eng && combat.has(q.o.id)))
    .filter(q => !flag(e, 'largeTarget') || isMonster(q.o) || q.o.engine)   // Large Target: only Monsters, Siege Engines and War Beasts can be In The Way
    .sort((a, b) => a.t - b.t).map(q => q.o);
  if (!err && m.side === 'good' && inway.some(o => armySide(o) === 'good' || G.models.some(f => f.alive && f.side === 'good' && touching(f, o)))) err = 'a friend is in the way';
  if (!err && inway.some(o => o.traitor && o.side !== m.side)) err = 'Gríma, whom they take for a friend, is in the way';
  // every obstruction in the order the shot meets them, closest to the shooter first (Rules Manual p.22)
  const order = [...l.pieces.map(p => ({ p, d: p.d })), ...inway.map(o => ({ o, d: Math.hypot(o.x - m.x, o.z - m.z) }))].sort((a, b) => a.d - b.d);
  return { err, r, l, inway, eng, order, combat };
}
/* Pinpoint Accuracy (Elfhelm): with his throwing spears no -1 for Moving, and he re-rolls failed To Hit, In The Way and To Wound rolls */
const pinSpears = m => !!flag(m, 'pinpointSpears') && m.gear.missile === 'tspear';
function shootNeed(m, e) {
  if (carriesCatapult(m)) return { need: S(m).sh + (inArc(m, e) ? 0 : 1) + (warded(e, m.side) ? 1 : 0), only6: m.st.moved > 0, movePen: false };
  let need = m.engine && engOf(m).rapid ? crewShoot(m, siegeFiring(m)) : flag(m, 'orcArchers') && m.howdah ? m.howdah.sh : S(m).sh;
  const movePen = m.st.moved > 0 && !pinSpears(m) && !(flag(m, 'deadlyShot') && !isCav(m)) && !flag(m, 'tentacles') && !flag(m, 'orcArchers');
  if (movePen) need++;
  if (e.gear.cloak && !isCav(e)) need++;
  if (warded(e, m.side)) need++;   // Protection of the Valar
  if (flag(e, 'shadow') && !G.sides[e.side].flameUsed) need = Math.max(need, 5);
  const only6 = flag(e, 'cloudOfBirds') || alive(e.side).some(o => o.fx.pall && edge(o, e) <= 6) || G.powers.some(p => p.key === 'blinding' && G.models[p.caster].side !== m.side && G.models[p.caster].alive && edge(G.models[p.caster], e) <= 6);
  return { need, only6, movePen };
}
/* Smoke Bombs (Dalamyr, Tabletop Admiral): a model hit but not slain must expend a Will Point, or else suffer Transfix and have its Fight
   halved until the End Phase of the turn. The model's controlling player chooses; the NPC spends a Will Point when it has one. */
async function smokeBombed(t) {
  if (!t.alive) return;
  let willPaid;
  if (isAI(t.side)) willPaid = t.W > 0;
  else willPaid = (await ask(`<h3>Smoke Bombs</h3><p>${esc(nm(t))} is hit but not slain: expend a Will Point, or be Transfixed and have his Fight halved until the End Phase.</p><div class="btnrow">${t.W > 0 ? '<button data-v="w">Expend a Will Point</button>' : ''}<button data-v="t">Transfixed, Fight halved</button></div>`, t.side)).v === 'w' && t.W > 0;
  if (willPaid) { spendWill(t, 1); log(`${nm(t)} expends a Will Point against the Smoke Bombs.`, t.side); }
  else { t.fx.transfix = 1; t.fx.smoked = 1; if (G.cur === t.id) G.cur = null; log(`${nm(t)} is Transfixed by the Smoke Bombs, and his Fight is halved until the End Phase.`, t.side); }
  G.ver++;
}
async function doShoot(m, e, opt = {}) {
  if ((m.engine && !engOf(m).rapid) || carriesCatapult(m)) return doSiegeShot(m, e);
  const why = opt.charge ? '' : canShoot(m); if (why) return flash(`${nm(m)}: ${why}.`);
  const info = shotInfo(m, e); if (info.err) return flash('Cannot shoot: ' + info.err);
  busy = true;
  // a War Beast with a Howdah: the shooter picks the Beast or its Howdah before rolling
  const aim = e.howdah && e.howdah.w > 0 ? await aimHowdah(m, e) : 'rider';
  const cavAim = isCav(e) && !e.engine && (flag(m, 'sharpshooter') || m.fx.haccuracy) ? await aimCav(m, e) : null;
  const W = MISSILES[m.gear.missile], groups = [];
  // a Bolt Thrower: its crew fire it, it keeps its facing, and its Siege Veteran may use his Might To Hit and To Wound (Rules Manual, Siege Veteran)
  const crew = m.engine ? siegeFiring(m) : [], by = m.engine ? vetOf(m, crew) || m : m;
  if (m.engine && !m.st.rapid) rapidShots(m, groups);
  m.st.shots = (m.st.shots || 0) + 1; m.st.shot = 1; for (const c of crew) c.st.shot = 1;
  if (!m.engine) { m.rot = Math.atan2(e.x - m.x, e.z - m.z); snapRot(m); }
  const { need, only6, movePen } = shootNeed(m, e);
  if (W.breath) fireFx(m, e); else arrowFx(m, e);
  let h = d6();
  if (W.shieldThrow && h < need && h < 6 && !only6) { groups.push({ label: `Shield Throw: ${nm(m)} re-rolls the To Hit roll`, side: m.side, dice: [h] }); h = d6(); }
  if (h === 1 && G.sides[m.side].key === 'LL' && kwHas(m, 'Lothlórien') && los(e, m).stalk) { groups.push({ label: `${nm(m)} shoots from hiding: re-roll the 1`, side: m.side, dice: [1] }); h = d6(); }
  if (pinSpears(m) && h < 6 && (only6 || h < need)) { groups.push({ label: `Pinpoint Accuracy: ${nm(m)} re-rolls the miss`, side: m.side, dice: [h] }); h = d6(); }
  if (gifted(m, 'legolas') && h < 6 && (only6 || h < need) && nearLorien(m)) { groups.push({ label: `Bow of the Galadhrim: ${nm(m)} re-rolls the miss`, side: m.side, dice: [h] }); h = d6(); }
  // “Tangado haid, leithio i philinn!” (Lindon): a Warrior within 3" of a friendly Hero that did not move re-rolls a failed To Hit roll
  if (h < 6 && (only6 || h < need) && G.sides[m.side].key === 'LIN' && !isHero(m) && !m.st.moved && alive(m.side).some(o => o !== m && isHero(o) && edge(o, m) <= 3)) { groups.push({ label: `${nm(m)}: “Tangado haid!” – re-roll the miss`, side: m.side, dice: [h] }); h = d6(); }
  const nat = h;
  if (!only6 && h < need && h < 6) h = await askMight(by, h, Math.min(6, need), 'To Hit roll');
  const hit = nat === 6 || (!only6 && h >= need);
  // Smoke Bombs: a natural 1 To Hit means Dalamyr's supply has run out for the rest of the game
  if (W.smoke && nat === 1) { m.gear.missile = m.gear.missile2 || null; delete m.gear.missile2; m.smokeOut = 1; log(`${nm(m)} rolls a 1 with the Smoke Bombs: his supply has run out.`, m.side); }
  groups.push({ label: `${nm(m)} shoots (${only6 ? '6 only' : need + '+'})${movePen ? ' after moving' : m.engine && m.st.rotated ? ' after turning' : ''}${m.engine ? `, shot ${m.st.shots} of ${m.st.rapid}` : ''}`, side: m.side, dice: [h], ok: hit, res: hit ? 'hit' : 'miss' });
  let tgt = hit ? e : null;
  const wayNeed = flag(m, 'masterArcher') ? 2 : 4;   // Master Archer (King's Huntsman): only a natural 1 fails an In The Way Test
  const accurate = m.fx.haccuracy || pinSpears(m) || !m.engine && alive(m.side).some(o => o.fx.haccuracy && edge(o, m) <= 6);
  const pin = info.eng && flag(m, 'pinpoint'), pointBlank = touching(m, e) && flag(m, 'deadlyShot');
  if (pin) { m.st.shots = shotsAllowed(m); groups.push({ label: 'Pinpoint Shot: no In The Way rolls, uses all his shots', side: m.side, dice: [] }); }
  const noWay = W.tentacles;
  // the obstructions are tested one at a time, closest to the shooter first; the first one the shot hits ends it
  if (tgt && !pin && !noWay) for (const s of info.order) {
    if (s.o) {
      const o = s.o;
      if (pointBlank) continue;
      let r = d6(); if (r < wayNeed && accurate) r = d6(); if (r < wayNeed) r = await askMight(m, r, wayNeed, 'In The Way Test');
      const ok = r >= wayNeed; groups.push({ label: `In The Way: ${nm(o)}`, side: m.side, dice: [r], ok, res: ok ? 'past it' : 'hit' });
      log(`In The Way: the shot ${ok ? 'passes' : 'hits'} ${nm(o)} (rolled ${r}).`, m.side);
      if (!ok) { tgt = o; break; }
    } else {
      const p = s.p;
      let r = d6(); if (r < wayNeed && accurate) r = d6(); if (r < wayNeed) r = await askMight(m, r, wayNeed, 'In The Way Test');
      const ok = r >= wayNeed; groups.push({ label: `In The Way: ${p.label}`, side: m.side, dice: [r], ok, res: ok ? 'past it' : 'blocked' });
      if (!ok) { tgt = null; log(`In The Way: ${nm(m)}'s shot strikes the ${p.label} (rolled ${r}).`, m.side); break; }
      log(`In The Way: the shot passes the ${p.label} (rolled ${r}).`, m.side);
    }
  }
  if (tgt && !pin && e.on != null) { const b = G.models[e.on]; if (b && b.alive && b.howdah && b.howdah.w > 0) {
    let r = d6(); if (r < wayNeed && accurate) r = d6(); if (r < wayNeed) r = await askMight(m, r, wayNeed, 'In The Way Test');
    const ok = r >= wayNeed; groups.push({ label: `In The Way: the Howdah`, side: m.side, dice: [r], ok, res: ok ? 'past it' : 'the Howdah' });
    if (!ok) { tgt = b; opt = Object.assign({}, opt, { howdah: 1 }); log(`In The Way: the shot strikes the Howdah of ${nm(b)} (rolled ${r}).`, m.side); }
  } }
  if (tgt && tgt === e && info.eng && !pin && flag(e, 'colossal')) groups.push({ label: `Colossal Frame: no roll for the models fighting ${nm(e)}`, side: m.side, dice: [] });
  if (tgt && tgt === e && info.eng && !pin && !flag(e, 'colossal')) {
    const r = d6(), ok = r >= 4; groups.push({ label: 'Shot into a fight', side: m.side, dice: [r], ok, res: ok ? 'the target' : 'a friend' });
    if (!ok) { /* any friend of the shooter in the Combat, closest first (Rules Manual p.26) */ const fr = G.models.filter(o => o.alive && o.side === m.side && o !== m && info.combat.has(o.id) && los(m, o).vis > 0).sort((a, b) => cdist(a, m) - cdist(b, m))[0]; if (fr) tgt = fr; }
  }
  if (tgt) {
    let part = 'rider';
    if (opt.howdah) part = 'howdah';
    else if (tgt === e && aim === 'howdah' && tgt.howdah.w > 0) part = 'howdah';
    if (part === 'howdah') { await woundRoll({ src: by, str: W.s, tgt, part, shot: 1, groups, label: `Wound S${W.s} → the Howdah (D${tgt.howdah.d})` }); tgt = null; }
  }
  if (tgt) {
    let part = 'rider';
    if (isCav(tgt)) {
      if (flag(m, 'sharpshooter') || m.fx.haccuracy) part = cavAim || easier(W.s, tgt);
      else { const n = MOUNTS[tgt.mount.key].monster ? 5 : 4; let r = d6(); if (r < n && accurate) r = d6();   // Heroic Accuracy / Take Aim: re-roll a failed test here too (Rules Manual p.67, p.82)
        groups.push({ label: `Rider or Mount? (${n}+ rider${n > 4 ? ', Monster mount' : ''})`, side: m.side, dice: [r], ok: r >= n, res: r >= n ? 'rider' : 'mount' }); part = r >= n ? 'rider' : 'mount'; }
    }
    if (part === 'rider' && passOn(tgt)) { const r = d6(); if (r <= 3) part = 'pass'; groups.push({ label: `Rider or Passenger? (1-3 ${UNITS[tgt.pass.uid].name.split(' ')[0]})`, side: m.side, dice: [r], ok: true, res: part === 'pass' ? 'the Passenger' : 'the rider' }); }
    const partTxt = part === 'pass' ? ` – the shot hits ${UNITS[tgt.pass.uid].name}` : isCav(tgt) ? (part === 'mount' ? ` – the shot hits his ${MOUNTS[tgt.mount.key].naam}` : ' – the shot hits the rider') : '';
    let mod = 0;
    if (flag(m, 'countLegolas') && alive('good').some(o => o.uid === 'gimli') && m.kills < (G.models.find(o => o.uid === 'gimli') || { kills: 0 }).kills) mod++;
    log(`${nm(m)} hits ${nm(tgt)}${tgt !== e ? ' (in the way)' : ''}${partTxt}.`, m.side);
    if (W.breath) await breathFire(m, tgt, part, W, groups);
    else {
      const mult = flag(tgt, 'missingScale') && tgt === e && nat === 6 ? W.s : 0;
      if (mult) groups.push({ label: `Missing Scale: a natural 6 on the shot at ${nm(tgt)}`, side: m.side, dice: [] });
      await woundRoll({ src: by, str: W.s, tgt, part, mod, mult, shot: 1, natReroll: !!(U(m).melee.noldorin && W.thrown), failReroll: pinSpears(m) || !!flag(m, 'baneKings'), groups, label: `Wound S${W.s} → ${part === 'pass' && tgt.pass ? UNITS[tgt.pass.uid].name : part === 'mount' ? MOUNTS[tgt.mount.key].naam : nm(tgt)}` });
      if (W.smoke && tgt && tgt.alive) await smokeBombed(tgt);
    }
    if (W.drag && tgt.alive && !(W.fire && flag(tgt, 'fireImmune'))) dragTo(tgt, m);
    if (W.shieldThrow && tgt.alive && !tgt.prone && !isCav(tgt) && U(tgt).base === 25) { knockDown(tgt); groups.push({ label: `${nm(tgt)} is knocked Prone by the shield`, side: m.side, dice: [] }); log(`${nm(tgt)} is knocked Prone by the shield.`, m.side); }
    // Master Archer: a slain enemy Hero or Monster restores his Might
    if (flag(m, 'masterArcher') && !tgt.alive && tgt.side !== m.side && (isHero(tgt) || isMonster(tgt))) { m.M = Math.max(m.M, U(m).mwf[0]); log(`Master Archer: ${nm(m)} regains his Might.`, m.side); }
  } else if (!hit) log(`${nm(m)} misses.`, m.side);
  if (W.shieldThrow) { m.gear.shield = 0; m.gear.shieldThrown = 1; m.gear.missile = m.gear.missileKeep; delete m.gear.missileKeep; refigure(m); log(`${nm(m)} has thrown his shield (his Defence stays the same).`, m.side); }
  tray(opt.charge ? 'Thrown before the charge' : 'Shooting', groups);
  busy = false; if (!opt.charge) afterAction();
  return true;
}
/* Breathe Fire. A Dragon: the model hit suffers a S10 hit that slays with any Wound it does not prevent, and every other model
   within 2" of it is Set Ablaze. Smaug: the model hit and every model within 2" of it suffer that hit, and those not slain are Set Ablaze. */
async function breathFire(m, t, part, W, groups) {
  const around = G.models.filter(o => o.alive && o !== t && edge(o, t) <= 2 + 1e-6);
  const burn = (o, why) => { if (!o.alive) return; if (flag(o, 'fireImmune')) { groups.push({ label: `${nm(o)}: immune to fire`, side: o.side, dice: [] }); return; } if (!o.ablaze) { o.ablaze = 1; log(`${nm(o)} is Set Ablaze${why}.`, m.side); } };
  const hit10 = async (o, p) => {
    if (flag(o, 'fireImmune')) { groups.push({ label: `${nm(o)}: immune to fire`, side: o.side, dice: [] }); return; }
    await woundRoll({ src: m, str: 10, tgt: o, part: p, slay: 1, groups, label: `Breathe Fire S10 → ${p === 'mount' ? MOUNTS[o.mount.key].naam : nm(o)}` });
  };
  if (W.breath === 'smaug') {
    await hit10(t, part); if (t.alive) burn(t, '');
    for (const o of around) { if (!o.alive) continue; const cav = isCav(o); await hit10(o, 'rider'); if (cav && o.alive && isCav(o) && !flag(o, 'fireImmune')) await hit10(o, 'mount'); burn(o, ''); }
  } else {
    await hit10(t, part);
    for (const o of around) burn(o, ' by the dragon-fire');
  }
  G.ver++;
}
function fireFx(a, b) {
  if (FAST) return;
  const p0 = eyeOf(a), p1 = new V(b.x, heightAt(b.x, b.z) + b.height * .5, b.z), mat = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending });
  const balls = Array.from({ length: 9 }, (_, i) => { const g = new THREE.Mesh(new THREE.SphereGeometry(.18 + i * .05, 8, 6), mat); scene.add(g); return g; });
  tween(520, k => balls.forEach((g, i) => { const t = Math.max(0, Math.min(1, k * 1.6 - i * .07)); g.position.lerpVectors(p0, p1, t); g.scale.setScalar(.4 + t); }), () => { for (const g of balls) { scene.remove(g); g.geometry.dispose(); } mat.dispose(); });
}
function easier(str, t) { const a = woundNeed(str, partD(t, 'rider')), b = woundNeed(str, MOUNTS[t.mount.key].d); const sc = n => n ? n[0] * 10 + (n[1] || 0) : 99; const c = passOn(t) ? sc(woundNeed(str, partD(t, 'pass'))) : 99; return c < sc(a) && c < sc(b) ? 'pass' : sc(b) < sc(a) ? 'mount' : 'rider'; }
function arrowFx(a, b) {
  if (FAST) return;
  const p0 = eyeOf(a), p1 = new V(b.x, heightAt(b.x, b.z) + b.height * .6, b.z);
  const g = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .6, 4), new THREE.MeshBasicMaterial({ color: 0x3b2a1a }));
  g.quaternion.setFromUnitVectors(new V(0, 1, 0), p1.clone().sub(p0).normalize()); scene.add(g);
  tween(380, k => { g.position.lerpVectors(p0, p1, k); g.position.y += Math.sin(k * Math.PI) * .8; }, () => { scene.remove(g); g.geometry.dispose(); });
}
async function nextShoot() {
  if (G.sh && G.sh.sub === 'heroic') { endHeroicShoot(); await nextHeroicShooter(); return refresh(); }
  if (G.active === G.priority) { G.active = other(G.priority); return refresh(); }
  await startFightPhase();
}

/* ---------- fight phase ---------- */
async function startFightPhase() {
  G.phase = 'fight'; G.cur = null; G.active = G.priority;
  for (const m of G.models) if (m.gear.missile === 'shieldthrow') aimShield(m, false);   // a shield that was aimed but not thrown
  refresh();
  await seepingDecay();
  pairCombats();
  await callousLeadership();
  await crownFire();
  await wraithWills('fight');
  await timeOfTheOrc();
  await deathCry();
  const dec = await declareHeroics('fight');
  for (const [id, h] of Object.entries(dec)) {
    const m = G.models[id];
    if (h === 'Heroic Strike') { m.fx.hstrikeDue = 1; log(`${nm(m)} declares Heroic Strike: D3 added to his Fight at the start of his first Combat.`, m.side); }
    if (h === 'Heroic Strength') m.fx.hstrength = 1;
    if (h === 'Heroic Defence') m.fx.hdefence = 1;
    if (h === 'Heroic Combat') { const fm = m.on != null && G.models[m.on] ? G.models[m.on] : m; /* a rider fights through his War Beast */ const f = G.fights.find(f => !f.done && (f.good.includes(fm.id) || f.evil.includes(fm.id))); if (f) f.hc = (f.hc || []).concat(m.id); }
  }
  await letHimGoDeclare(dec);
  for (const [id, h] of Object.entries(dec)) if (h === 'Heroic Challenge') await issueChallenge(G.models[id]);
  for (const m of alive()) { const bk = bondKiller(m); if (bk) await issueChallenge(m, bk); }   // Unbreakable Bond: a free Challenge against the slayer of the brother
  for (const m of alive()) if (flag(m, 'ironskin') && !m.fx.hdefence && G.fights.some(f => f[m.side].includes(m.id) && f[other(m.side)].some(i => isHero(G.models[i])))) { m.fx.hdefence = 1; log(`${nm(m)}: Ironskin – a free Heroic Defence.`, m.side); }
  if (!G.fights.length) log('No fights this turn.');
  refresh();
}
/* the defended position a fight is over, if any. safe: nobody else reaches either of them on his own side, so the Barrier counts;
   cross: the attacker may take the place of a defender he slays (Rules Manual p.55-56) */
function barrierOf(f) {
  for (const L of G.links || []) {
    if (!linkOn(L)) continue;
    const a = G.models[L.a], d = G.models[L.d];
    if (!f[a.side].includes(a.id) || !f[d.side].includes(d.id)) continue;
    const foesOfA = f[d.side].some(i => i !== d.id && G.models[i].alive && touching(G.models[i], a)), foesOfD = f[a.side].some(i => i !== a.id && G.models[i].alive && touching(G.models[i], d));
    return { a, d, what: L.door ? 'doorway' : levelAt(d.x, d.z) ? 'ledge' : 'barrier', x: d.x, z: d.z, safe: !d.prone && !foesOfA && !foesOfD, cross: !foesOfA };   // a Prone model never defends a Barrier (Rules Manual p.39)
  }
  return null;
}
function pairCombats() {
  const ms = alive().filter(m => engaged(m)), adj = new Map(ms.map(m => [m.id, []]));
  for (const a of ms) for (const b of ms) if (a.id < b.id && a.side !== b.side && touching(a, b)) { adj.get(a.id).push(b.id); adj.get(b.id).push(a.id); }
  const seen = new Set(), comps = [];
  for (const m of ms) { if (seen.has(m.id)) continue; const ids = [], st = [m.id]; seen.add(m.id);
    while (st.length) { const c = st.pop(); ids.push(c); for (const n of adj.get(c)) if (!seen.has(n)) { seen.add(n); st.push(n); } } comps.push(ids); }
  G.fights = [];
  const add = (good, evil) => G.fights.push({ k: G.fights.length, good, evil, done: 0, sup: { good: [], evil: [] }, supOf: {} });   // supOf: which fighter each supporter stands behind
  for (const ids of comps) {
    const g = ids.filter(i => G.models[i].side === 'good'), e = ids.filter(i => G.models[i].side === 'evil');
    if (g.length === 1 || e.length === 1) { add(g, e); continue; }
    const tryRole = (X, Y) => {
      const asg = new Map(X.map(x => [x, []]));
      const match = (x, vis) => { for (const y of adj.get(x)) { if (vis.has(y)) continue; vis.add(y); const owner = [...asg.entries()].find(([, ys]) => ys.includes(y));
        if (!owner) { asg.get(x).push(y); return true; }
        if (owner[1].length > 1) { owner[1].splice(owner[1].indexOf(y), 1); asg.get(x).push(y); return true; }
        if (match(owner[0], vis)) { asg.get(owner[0]).splice(asg.get(owner[0]).indexOf(y), 1); asg.get(x).push(y); return true; } } return false; };
      for (const x of X) if (!match(x, new Set())) return null;
      for (const y of Y) if (![...asg.values()].some(ys => ys.includes(y))) { const xs = adj.get(y).filter(x => asg.has(x)).sort((a, b) => asg.get(a).length - asg.get(b).length); asg.get(xs[0]).push(y); }
      return asg;
    };
    const smaller = g.length <= e.length ? [g, e, 'good'] : [e, g, 'evil'];
    let asg = tryRole(smaller[0], smaller[1]), role = smaller[2];
    if (!asg) { asg = tryRole(smaller[1], smaller[0]); role = other(role); }
    if (!asg) { add(g, e); continue; }
    for (const [x, ys] of asg) role === 'good' ? add([x], ys) : add(ys, [x]);
  }
  const supported = new Set();
  for (const m of alive()) {
    const sp = canSpear(m);
    if (!sp || engaged(m) || m.prone || m.fx.transfix || m.st.shot || m.st.knocked) continue;
    const friend = alive(m.side).find(o => o !== m && engaged(o) && touching(o, m) && !supported.has(o.id) && !o.ringOn && !onlyVsInvisible(o)); if (!friend) continue;
    const f = G.fights.find(f => f[m.side].includes(friend.id)); if (!f) continue;
    f.sup[m.side].push(m.id); f.supOf[m.id] = friend.id; supported.add(friend.id);
  }
  // a pike may support a friend who is supporting with a pike (second rank)
  const pikeUsed = new Set();
  for (const m of alive()) {
    if (!m.gear.pike || engaged(m) || m.prone || m.fx.transfix || m.st.knocked || G.fights.some(f => f.sup[m.side].includes(m.id))) continue;
    const front = alive(m.side).find(o => o !== m && o.gear.pike && !engaged(o) && touching(o, m) && !pikeUsed.has(o.id) && G.fights.some(f => f.sup[m.side].includes(o.id)));
    if (!front) continue;
    const f = G.fights.find(f => f.sup[m.side].includes(front.id));
    f.sup[m.side].push(m.id); f.supOf[m.id] = f.supOf[front.id]; pikeUsed.add(front.id);
  }
  // Shieldwall; The Gleaming Horde (Easterlings) gives it on horseback too, to Heroes without a shield as well
  const sw = m => !m.prone && ((flag(m, 'shieldwall') && hasShield(m) && !isCav(m)) || (flag(m, 'gleaming') && isCav(m) && (hasShield(m) || isHero(m))));
  for (const m of alive()) m.fx.shieldwall = sw(m) && alive(m.side).filter(o => o !== m && sw(o) && touching(o, m)).length >= 2 ? 1 : 0;
  G.ver++;
}
const mType = m => m.gear && (m.gear.hammer || m.gear.halberd || m.gear.hahGear) ? 'hah' : m.gear && m.gear.noHah ? 'hand' : U(m).melee.type === 'twin' && isCav(m) ? 'hand' : U(m).melee.type; // Twin Elven Blades only on foot
const hasShield = m => !!(m.gear.shield || (U(m).shieldBase && !m.noShield));
/* Shield Throw (Lurtz): once per game, while he still carries his shield */
const shieldReady = m => !!(flag(m, 'shieldThrow') && m.gear.shield && !m.gear.shieldThrown);
function shieldShootable(m) {
  if (m.gear.missile === 'shieldthrow') return !canShoot(m);
  if (!shieldReady(m)) return false;
  const k = m.gear.missile; m.gear.missile = 'shieldthrow'; const ok = !canShoot(m); m.gear.missile = k; return ok;
}
function aimShield(m, on) {
  if (on && shieldReady(m) && m.gear.missile !== 'shieldthrow') { m.gear.missileKeep = m.gear.missile; m.gear.missile = 'shieldthrow'; }
  if (!on && m.gear.missile === 'shieldthrow') { m.gear.missile = m.gear.missileKeep; delete m.gear.missileKeep; }
  G.ver++;
}
const canShieldWith = m => hasShield(m) || m.gear.woodSpear || (flag(m, 'pikeShield') && m.gear.pike) || flag(m, 'shieldBlades') || flag(m, 'defendWhiteCity');   // Shield of Blades (Dragon Knight); Defend the White City! (Irolas, shields without a shield)   // Shield of Blades (Dragon Knight)
/* Banners (Rules Manual p.80): a friendly model within range of a standing banner, with Line of Sight to it, that is in
   the Combat or Supporting in it lets one model of the Combat re-roll one Duel dice. A banner that only affects models
   with some keyword (Imrahil for Dol Amroth, a Bear for Beornings) needs one of those models in range itself, and only
   those models may re-roll. Returns the ids of the models whose dice may be re-rolled, or null. */
function bannerFor(f, side) {
  const ids = f[side].concat(f.sup[side]), out = new Set(), all = () => ids.forEach(i => out.add(i));
  if (ids.some(i => mGoblin(G.models[i])) && (drumsDeep(side) || liveProps().some(o => o.kind === 'drum' && o.owner === side && drumPlaying(o) && ids.some(i => mGoblin(G.models[i]) && Math.hypot(G.models[i].x - o.x, G.models[i].z - o.z) <= 18 + G.models[i].r)))) all();
  const imr = alive(side).find(b => flag(b, 'dolAmrothBanner') && !b.prone);
  if (raisedBanner(side, 'dolguldur')) for (const i of ids) if (kwHas(G.models[i], 'Gundabad')) out.add(i);   // Raise the Banners: the Banner of Dol Guldur
  if (imr) for (const i of ids) { const o = G.models[i]; if (o !== imr && kwHas(o, 'Dol Amroth') && edge(imr, o) <= 6 && canSee(o, imr)) out.add(i); }
  // Rule Through Fear (the Dark Marshal): friendly Warriors treat him as a banner with a range of 6"
  for (const dm of alive(side).filter(b => b.fx.ruleFear && !b.prone)) for (const i of ids) { const o = G.models[i]; if (!isHero(o) && edge(dm, o) <= 6 && (o === dm || canSee(o, dm))) out.add(i); }
  // The Great Eye: friendly models treat the Great Eye Marker as a banner (3")
  for (const o of liveProps().filter(o => o.kind === 'greatEye' && o.owner === side)) for (const i of ids) { const q = G.models[i]; if (Math.hypot(q.x - o.x, q.z - o.z) - q.r - o.r <= 3 + 1e-6) out.add(i); }
  // Herald of Victory: friendly Easterlings treat Amdûr as a banner (6" once he has slain the enemy General)
  for (const h of alive(side).filter(b => flag(b, 'herald') && !b.prone)) for (const i of ids) { const o = G.models[i]; if (kwHas(o, 'Easterling') && edge(h, o) <= (h.heraldWon ? 6 : 3) && (o === h || canSee(o, h))) out.add(i); }
  // Commanding Bellow (Corsair Fleets): friendly Corsairs treat a Corsair Bo'sun as a banner (3"). A Hero bearer passes nothing on (Rules Manual p.80)
  for (const i of ids) { const o = G.models[i]; if (kwHas(o, 'Corsair') && alive(side).some(b => flag(b, 'commandingBellow') && !b.prone && edge(b, o) <= 3 && (b === o || canSee(o, b)))) out.add(i); }
  // Followers of the Bear: a Beorning treats a friendly Bear model as a banner
  for (const i of ids) { const o = G.models[i]; if (flag(o, 'bearFollower') && alive(side).some(b => b !== o && kwHas(b, 'Bear') && !b.prone && edge(b, o) <= 3 && canSee(o, b))) out.add(i); }
  // Westfold Redshields treat Erkenbrand as a banner (3", Line of Sight)
  for (const b of alive(side).filter(b => b.uid === 'erkenbrand' && !b.prone)) for (const i of ids) { const o = G.models[i]; if (o.gear.redshield && edge(b, o) <= 3 && canSee(o, b)) out.add(i); }
  // Official Meals (Bill the Pony): friendly Fellowship models treat Bill as a banner (3″, Line of Sight)
  for (const b of alive(side).filter(b => b.uid === 'bill' && !b.prone)) for (const i of ids) { const o = G.models[i]; if (o !== b && armyOf(o) === 'FP' && edge(b, o) <= 3 && canSee(o, b)) out.add(i); }
  if (alive(side).some(b => !b.prone && (b.gear.banner || flag(b, 'bannerRange')) && ids.some(i => { const o = G.models[i], rng = flag(b, 'bannerRange') || (b.gear.banner && flag(b, 'standard')) || 3; return edge(b, o) <= rng && (b === o || canSee(o, b)); }))) all();
  return out.size ? out : null;
}
const readied = foes => foes.some(o => flag(o, 'readied') || alive(o.side).some(r => flag(r, 'readied') && !engaged(r) && touching(r, o)));
const cavCharging = (m, foes) => isCav(m) && m.st.charged && !m.st.overCharge && !m.st.chargeTerrain && !m.fx.transfix && foes.every(o => !isCav(o) && kwHas(o, 'Infantry')) && !readied(foes);
/* opens a fight and returns a promise that resolves when it is closed */
/* ---------- showing a fight on the board ---------- */
const fightG = new THREE.Group(); scene.add(fightG);
let focusF = null;
function fightMembers(f) {
  const al = ids => ids.map(i => G.models[i]).filter(m => m && m.alive);
  return { good: al(f.good), evil: al(f.evil), sg: al(f.sup.good), se: al(f.sup.evil) };
}
function drawFight(f, strong) {
  clearG(fightG); if (!f || !G) return;
  const F = fightMembers(f);
  const ring = (m, col, w) => { for (let k = 0; k < w; k++) fightG.add(loop3(m.x, m.z, m.r + .1 + k * .06, col, .95 - k * .2)); };
  for (const m of F.good) ring(m, 0x4f8ae0, strong ? 3 : 2);
  for (const m of F.evil) ring(m, 0xe0533c, strong ? 3 : 2);
  for (const m of F.sg.concat(F.se)) ring(m, 0x9fe08a, 2);
  for (const a of F.good) for (const b of F.evil) if (touching(a, b)) {
    const y = Math.max(heightAt(a.x, a.z), heightAt(b.x, b.z)) + .9;
    fightG.add(line3([new V(a.x, y, a.z), new V(b.x, y, b.z)], 0xffe2a0, .95));
    fightG.add(line3([new V(a.x, y + .03, a.z), new V(b.x, y + .03, b.z)], 0xffe2a0, .6));
  }
  for (const s of F.sg.concat(F.se)) { const fr = (s.side === 'good' ? F.good : F.evil).find(o => touching(o, s)); if (fr) fightG.add(line3([new V(s.x, heightAt(s.x, s.z) + .7, s.z), new V(fr.x, heightAt(fr.x, fr.z) + .7, fr.z)], 0x9fe08a, .8)); }
}
function focusFight(f) {
  if (FAST || !f) return;
  focusF = f; drawFight(f, true);
  const all = Object.values(fightMembers(f)).flat(); if (!all.length) return;
  const cx = all.reduce((a, m) => a + m.x, 0) / all.length, cz = all.reduce((a, m) => a + m.z, 0) / all.length;
  const spread = Math.max(2, ...all.map(m => Math.hypot(m.x - cx, m.z - cz) + m.r));
  // keep the viewing direction, come closer; shift the target so the fight sits left of the docked panel
  const dir = camera.position.clone().sub(controls.target); dir.y = 0; if (dir.length() < .1) dir.set(0, 0, 1); dir.normalize();
  const dist = Math.max(9, spread * 3.2), side = new V(dir.z, 0, -dir.x), wide = innerWidth > 900 ? spread * .9 + 1.5 : 0;
  const tgt = new V(cx, heightAt(cx, cz) + .5, cz).addScaledVector(side, wide);
  const pos = tgt.clone().addScaledVector(dir, dist); pos.y = tgt.y + dist * .85;
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  tween(650, k => { const q = ease(k); camera.position.lerpVectors(p0, pos, q); controls.target.lerpVectors(t0, tgt, q); });
  $('modal').classList.add('dock');
  renderMarkers(); renderBadges(); renderHint();
}
function unfocusFight() { focusF = null; clearG(fightG); $('modal').classList.remove('dock'); renderBadges(); }
/* Horn of Gondor (TTA): at the start of a Combat in which Boromir is outnumbered he may blow it; one enemy in the Combat, chosen by its own
   player, takes a Courage Test. If it fails, no Duel Roll is made and Boromir wins. Returns the side that wins this way, or null. */
async function hornOfGondor(f) {
  for (const side of ['good', 'evil']) {
    const foe = other(side), live = s => f[s].map(i => G.models[i]).filter(m => m.alive);
    const b = live(side).find(m => flag(m, 'hornOfGondor') && !m.fx.transfix && !m.paralysed); if (!b || live(foe).length <= live(side).length) continue;
    const pool = live(foe).concat(f.sup[foe].map(i => G.models[i]).filter(m => m.alive));
    if (!isAI(side) && (await ask(`<h3>Horn of Gondor</h3><p>${esc(nm(b))} is outnumbered. Blow the Horn? One enemy in the Combat (its player chooses) takes a Courage Test; if it fails, there is no Duel Roll and Boromir wins.</p><div class="btnrow"><button class="seal" data-v="y">Blow the Horn</button><button data-v="n">No</button></div>`, side)).v !== 'y') continue;
    // the bravest first: a model that passes by itself, then the best chance on 2D6 with the Might and Will a Hero can add
    const nerve = m => courageAuto(m, 'horn') ? -99 : S(m).c - courageBonus(m, 'horn') - (isHero(m) ? will(m) + might(m) : 0);
    pool.sort((x, y) => nerve(x) - nerve(y));
    const t = pool.length < 2 || isAI(foe) ? pool[0] : G.models[+(await ask(`<h3>Horn of Gondor</h3><p>${esc(nm(b))} blows the Horn. Which of your models takes the Courage Test?</p><div class="btnrow col">${pool.map((m, i) => `<button ${i ? '' : 'class="seal"'} data-v="${m.id}">${esc(nm(m))} (Courage ${S(m).c}+)</button>`).join('')}</div>`, foe)).v] || pool[0];
    log(`${nm(b)} blows the Horn of Gondor.`, side);
    const groups = [], ok = await courage(t, 'horn', groups); tray('Horn of Gondor', groups);
    delete G.passed[t.id + 'horn'];   // every blast of the Horn is a new test
    if (!ok) { log(`${nm(t)} falters: ${nm(b)} wins the Combat without a Duel Roll.`, side); return side; }
  }
  return null;
}
function openCombat(f) {
  return new Promise(async done => {
    if (busy || f.done) return done();
    const hcLeft = G.fights.filter(x => !x.done && x.hc && x.hc.length);
    if (hcLeft.length && !(f.hc && f.hc.length)) { flash(`Resolve the Heroic Combat fight${hcLeft.length > 1 ? 's' : ''} first (the red marker${hcLeft.length > 1 ? 's' : ''} with !).`); return done(); }
    // Heroic Strike (Rules Manual, Heroic Strike section): the D3 is rolled at the start of the first Combat the Hero is involved in this Fight Phase
    { const F = fightMembers(f); for (const m of F.good.concat(F.evil)) if (m.fx.hstrikeDue) { const r = d3(); m.fx.hstrikeDue = 0; m.fx.hstrike = r; log(`${nm(m)}: Heroic Strike +${r} Fight.`, m.side); } }
    if (!f.good.some(i => G.models[i].alive) || !f.evil.some(i => G.models[i].alive)) { f.done = 1; log('This fight falls away: one side is gone.'); afterAction(); return done(); }
    busy = true;
    if (['good', 'evil'].some(s => !isAI(s))) focusFight(f);
    const horn = await hornOfGondor(f);
    const ms = side => f[side].map(i => G.models[i]).filter(m => m.alive);
    const optsFor = side => {
      let h = '';
      for (const m of ms(side)) {
        const t = mType(m);
        if (t === 'hah') h += flag(m, 'burly') ? `<label title="Burly: no -1 on the Duel roll; +1 To Wound"><input type="checkbox" name="two${m.id}" checked> ${esc(fnames[m.id])}: two-handed (Burly)</label>`
          : `<label title="-1 on the Duel roll, +1 To Wound"><input type="checkbox" name="two${m.id}"> ${esc(fnames[m.id])}: two-handed</label>`;
        if (t === 'gimli') h += `<label><select name="gim${m.id}"><option value="axes">Two axes: 3 Attacks</option><option value="2h">Two-handed axe: +1 To Wound</option></select></label>`;
        if (flag(m, 'reckless') && !m.fx.transfix) h += `<label title="Reckless Fighter: -1 Defence and +1 Strength until this Combat is resolved"><input type="checkbox" name="reck${m.id}"> ${esc(fnames[m.id])}: Reckless Fighter</label>`;
        if (flag(m, 'unhinged') && m.st.charged && !m.fx.transfix) h += `<label title="-1 on his Duel dice; if his side wins he re-rolls failed To Wound rolls"><input type="checkbox" name="unh${m.id}"> ${esc(fnames[m.id])}: Unhinged Charge</label>`;
        if (t === 'twin') h += `<label>${esc(fnames[m.id])} <select name="twin${m.id}"><option value="three">Twin blades: 3 Attacks</option><option value="hah">Hand-and-a-half: -1 Duel, +1 To Wound</option><option value="parry">Parry (counts as Shielding)</option></select></label>`;
      }
      if (ms(side).length && !ms(side).every(m => mType(m) === 'twin') && ms(side).every(m => (canShieldWith(m) || m.gear.lightShield || mType(m) === 'twin') && !isCav(m))) h += `<label><input type="checkbox" name="shield_${side}"> Shielding <small>(double dice, no Strikes)</small>${f.sup[side].length ? ' (your supporters then cannot help)' : ''}</label>`;
      return h;
    };
    const fnames = shortNames(['good', 'evil'].flatMap(s => ms(s).concat(f.sup[s].map(i => G.models[i]))));
    const sumSide = side => `<ul class="fighters">${ms(side).map(m => `<li><span class="who" data-mid="${m.id}">${esc(fnames[m.id])}</span> <small>F${S(m).f} A${S(m).a}${m.prone ? ' · prone' : ''}</small></li>`).join('')}${f.sup[side].map(i => `<li><span class="who" data-mid="${i}">${esc(fnames[i])}</span> <small>support</small></li>`).join('')}</ul>`;
    const vals = {};
    for (const side of ['good', 'evil']) if (isAI(side) && window.AI) Object.assign(vals, AI.combatOptions(side, ms(side), ms(other(side)), f));
    const showFor = ['good', 'evil'].filter(s => !isAI(s) && optsFor(s));
    if (showFor.length && NET) {
      for (const sd of showFor) {
        const r = await ask(`<h3>Fight – ${SIDE[sd].naam} chooses</h3><div class="cols"><div class="col good"><h4>Good</h4>${sumSide('good')}${sd === 'good' ? optsFor('good') : ''}</div><div class="vs">vs</div><div class="col evil"><h4>Evil</h4>${sumSide('evil')}${sd === 'evil' ? optsFor('evil') : ''}</div></div><div class="btnrow"><button class="seal" data-v="go">${sd === showFor[showFor.length - 1] ? 'Roll the Duel' : 'Confirm'}</button></div>`, sd);
        Object.assign(vals, r.vals);
      }
    } else if (showFor.length) {
      const r = await ask(`<h3>Fight</h3><div class="cols"><div class="col good"><h4>Good</h4>${sumSide('good')}${showFor.includes('good') ? optsFor('good') : ''}</div><div class="vs">vs</div><div class="col evil"><h4>Evil</h4>${sumSide('evil')}${showFor.includes('evil') ? optsFor('evil') : ''}</div></div><div class="btnrow"><button class="seal" data-v="go">Roll the Duel</button></div>`);
      Object.assign(vals, r.vals);
    }
    const use2h = id => { const m = G.models[id], t = mType(m); return t === '2h' || m.gear.twoH || (t === 'hah' && vals['two' + id]) || (t === 'gimli' && vals['gim' + id] === '2h') || (t === 'twin' && vals['twin' + id] === 'hah'); };
    const twinOf = id => vals['twin' + id] || 'three';
    const shielding = { good: !!vals.shield_good, evil: !!vals.shield_evil };
    for (const side of ['good', 'evil']) { const tw = ms(side).filter(m => mType(m) === 'twin'); if (tw.length && tw.length === ms(side).length && tw.every(m => twinOf(m.id) === 'parry')) shielding[side] = true; }
    const D = { f, dice: { good: [], evil: [] }, use2h: {}, shielding, notes: [], done, twin: {}, cno: cannotGetOut(f), unh: {}, auto: horn };
    if (horn) D.notes.push('Horn of Gondor: no Duel Roll is made, Boromir wins the Combat.');
    const wall = barrierOf(f); if (wall && wall.safe) D.notes.push(`${nm(wall.d)} defends the ${wall.what}: ${nm(wall.a)} needs a 4+ for every Strike to get past it, and is the one who Backs Away.`);
    for (const side of ['good', 'evil']) for (const m of ms(side)) if (vals['reck' + m.id] && flag(m, 'reckless') && !m.fx.transfix) { m.st.reckless = 1; D.notes.push(`Reckless Fighter: ${nm(m)} drops his guard (-1 Defence, +1 Strength) for this Combat.`); log(`${nm(m)} fights recklessly (-1 Defence, +1 Strength).`, side); }
    for (const id of D.cno) D.notes.push(`“We cannot get out, they are coming.”: ${nm(G.models[id])} has +1 Fight against a foe with nowhere to go.`);
    for (const side of ['good', 'evil']) for (const m of ms(side)) if (vals['unh' + m.id] && flag(m, 'unhinged') && m.st.charged && !m.fx.transfix) { D.unh[m.id] = 1; D.notes.push(`Unhinged Charge: ${nm(m)} takes -1 on his Duel dice.`); log(`${nm(m)} declares an Unhinged Charge.`, side); }
    for (const side of ['good', 'evil']) for (const m of ms(side)) if (mType(m) === 'twin') D.twin[m.id] = twinOf(m.id);
    for (const side of ['good', 'evil']) {
      for (const m of ms(side)) {
        if (m.paralysed) continue;
        let a = S(m).a;
        if (mType(m) === 'gimli' && vals['gim' + m.id] !== '2h') a = 3;
        if (mType(m) === 'twin' && twinOf(m.id) === 'three') a = 3;
        if (!(wall && wall.safe) && cavCharging(m, ms(other(side)))) a++;   // no Extra Attack for a charge into a model defending a Barrier
        if (flag(m, 'monstrousCharge') && m.st.charged) a++;   // a Fell Beast rider gets both this and the Cavalry charge bonus
        if (ms(other(side)).some(t => touching(m, t) && chalFoe(m, t))) a++;
        if (shielding[side]) a *= 2;
        const twoH = use2h(m.id); D.use2h[m.id] = twoH; if (m.gear.flail) m.st.flail = twoH ? 1 : 0;
        const pen = twoH && !U(m).melee.masterForged && mType(m) !== 'gimli' && !flag(m, 'burly') ? 1 : 0, bpen = (m.gear.banner && !flag(m, 'noBannerPen') ? 1 : 0) + (U(m).melee.unarmed ? 1 : 0) + (D.unh[m.id] ? 1 : 0) + sunInEyes(m, ms(other(side)));
        if (!horn) for (let i = 0; i < a; i++) { const nat = d6(); D.dice[side].push({ mid: m.id, nat, pen: pen + bpen, v: nat === 6 && pen && !U(m).melee.unarmed ? 6 : Math.max(1, nat - pen - bpen) }); }
        if (!horn && flag(m, 'sebastian')) { const nat = d6(); D.dice[side].push({ mid: m.id, nat, pen: 0, v: nat, seb: 1 }); D.notes.push(`Sebastian: ${nm(m).split(',')[0]} rolls one more dice, which Might cannot change.`); }
      }
      if (!horn) for (const id of f.sup[side]) { const m = G.models[id]; if (!m.alive || shielding[side]) continue; const nat = d6(), pen = (m.gear.banner ? 1 : 0) + sunInEyes(m, ms(other(side))); D.dice[side].push({ mid: m.id, nat, pen, v: Math.max(1, nat - pen), sup: 1 }); }
    }
    // "Now for wrath, now for ruin, and the red dawn" (Ride Out): Cavalry that Charged this turn re-roll any 1s of their Duel Roll
    for (const d of D.dice.good.concat(D.dice.evil)) {
      const m = G.models[d.mid]; if (d.nat !== 1 || armyOf(m) !== 'RO' || !isCav(m) || !m.st.charged || doomStop(d)) continue;
      const nat = d6(); d.nat = nat; d.v = nat === 6 && D.use2h[d.mid] ? 6 : Math.max(1, nat - d.pen);
      D.notes.push(`The red dawn: ${nm(m)} re-rolls a 1 → ${d.v}.`);
    }
    // read-only test hook: the Duel Roll dice of this Combat, per side (not part of the game state)
    window.__duelDice = { good: D.dice.good.map(d => ({ mid: d.mid, v: d.v })), evil: D.dice.evil.map(d => ({ mid: d.mid, v: d.v })) };
    for (const side of ['good', 'evil']) {
      const r = ms(side).find(m => flag(m, 'swiftParry') && !m.fx.transfix), foe = other(side);
      if (!r || !D.dice[foe].length) continue;
      const hi = D.dice[foe].reduce((a, b) => a.v >= b.v ? a : b), myBest = Math.max(...D.dice[side].map(d => d.v), 0);
      if (hi.v < myBest || hi.v < 4) continue;   // Rules Manual/TTA: Rúmil MAY force the re-roll; a re-roll of a 1-3 only risks a worse dice (average 3.5)
      const old = hi.v, nat = d6(); hi.nat = nat; hi.v = nat === 6 && D.use2h[hi.mid] ? 6 : Math.max(1, nat - hi.pen);
      D.notes.push(`Swift Parry: ${nm(r)} makes the enemy re-roll a ${old} → ${hi.v}.`); log(`Swift Parry: ${nm(r)} makes the enemy re-roll a ${old} (now ${hi.v}).`, side);
    }
    const used = { good: 0, evil: 0 };
    for (let k = 0; k < 2; k++) {
      const ld = leader(D), lose = ld === 'good' ? 'evil' : ld === 'evil' ? 'good' : null;
      if (!lose || used[lose]) break;
      const may = drumFor(f, lose) ? null : bannerFor(f, lose), pool = D.dice[lose].filter(d => !may || may.has(d.mid));
      if (!(may || drumFor(f, lose)) || !pool.length) break;
      const low = pool.reduce((a, b) => a.v <= b.v ? a : b), old = low.v;
      if (doomStop(low)) { D.notes.push(`${nm(G.models[low.mid])}: Sense of impending doom: no re-roll of a 1.`); break; }
      const nat = d6();
      low.nat = nat; low.v = nat === 6 && D.use2h[low.mid] ? 6 : Math.max(1, nat - low.pen); used[lose] = 1;
      low.rr = 1;   // a dice is never re-rolled twice
      D.notes.push(`${SIDE[lose].naam} re-rolls with a banner: ${old} → ${low.v}.`);
    }
    for (const side of ['good', 'evil']) {
      const ld = leader(D); if (!ld || ld === side) continue;
      const h = ms(side).find(m => flag(m, 'lordWest') && !m.fx.transfix && D.dice[side].some(d => d.mid === m.id)); if (!h) continue;
      const low = D.dice[side].filter(d => d.mid === h.id).reduce((a, b) => a.v <= b.v ? a : b), old = low.v;
      if (doomStop(low)) { D.notes.push(`${nm(G.models[low.mid])}: Sense of impending doom: no re-roll of a 1.`); continue; }
      const nat = d6();
      low.nat = nat; low.v = nat === 6 && D.use2h[low.mid] ? 6 : Math.max(1, nat - low.pen);
      D.notes.push(`Lord of the West: ${nm(h)} re-rolls a ${old} → ${low.v}.`); log(`Lord of the West: ${nm(h)} re-rolls a Duel dice (${old} → ${low.v}).`, side);
    }
    // The Dragon's Hoard: with 2 or more gold a model may re-roll one of its Duel dice
    for (const side of ['good', 'evil']) for (const h of ms(side).filter(m => hoardGold(m) >= 2 && !m.fx.transfix)) {
      const ld = leader(D); if (!ld || ld === side) break;
      const own = D.dice[side].filter(d => d.mid === h.id); if (!own.length) continue;
      const low = own.reduce((a, b) => a.v <= b.v ? a : b), old = low.v;
      if (doomStop(low)) { D.notes.push(`${nm(G.models[low.mid])}: Sense of impending doom: no re-roll of a 1.`); continue; }
      const nat = d6();
      low.nat = nat; low.v = nat === 6 && D.use2h[low.mid] ? 6 : Math.max(1, nat - low.pen);
      D.notes.push(`The Dragon’s Hoard: ${nm(h)} re-rolls a ${old} → ${low.v}.`); log(`The Dragon’s Hoard: ${nm(h)} re-rolls a Duel dice (${old} → ${low.v}).`, side);
    }
    // Ruthless Commander (Delgamar, Corsair Fleets): once per Combat, a Corsair Warrior within 3″ of him may re-roll one Duel dice, after the
    // other re-rolls. If the Corsairs then lose the Duel, that Warrior suffers a Strength 2 hit (resolveDuel). The lowest of its dice is re-rolled.
    for (const side of ['good', 'evil']) {
      const ld = leader(D); if (!ld || ld === side || D.ruthless) continue;
      const dg = alive(side).find(m => flag(m, 'ruthless') && !m.fx.transfix && !m.prone); if (!dg) continue;   // Delgamar need not be in the fight
      const cands = ms(side).filter(m => !isHero(m) && kwHas(m, 'Corsair') && edge(dg, m) <= 3 && D.dice[side].some(d => d.mid === m.id));
      if (!cands.length) continue;
      const cor = cands[0], low = D.dice[side].filter(d => d.mid === cor.id).reduce((a, b) => a.v <= b.v ? a : b), old = low.v;
      if (doomStop(low)) { D.notes.push(`${nm(cor)}: Sense of impending doom: no re-roll of a 1.`); continue; }
      const nat = d6();
      low.nat = nat; low.v = nat === 6 && D.use2h[low.mid] ? 6 : Math.max(1, nat - low.pen);
      D.ruthless = { side, mid: cor.id, by: dg.id };
      D.notes.push(`Ruthless Commander: ${nm(cor)} re-rolls a ${old} → ${low.v}.`); log(`Ruthless Commander: ${nm(cor)} re-rolls a Duel dice (${old} → ${low.v}).`, side);
    }
    // She is always hungry: having fed this turn, Shelob may re-roll one of her Duel dice
    for (const side of ['good', 'evil']) for (const h of ms(side).filter(m => m.fx.hungry && !m.fx.transfix)) {
      const ld = leader(D); if (!ld || ld === side) break;
      const own = D.dice[side].filter(d => d.mid === h.id); if (!own.length) continue;
      const low = own.reduce((a, b) => a.v <= b.v ? a : b), old = low.v;
      if (doomStop(low)) { D.notes.push(`${nm(G.models[low.mid])}: Sense of impending doom: no re-roll of a 1.`); continue; }
      const nat = d6();
      low.nat = nat; low.v = Math.max(1, nat - low.pen);
      D.notes.push(`She is always hungry: ${nm(h)} re-rolls a ${old} → ${low.v}.`); log(`She is always hungry: ${nm(h)} re-rolls a Duel dice (${old} → ${low.v}).`, side);
    }
    await galadrielsLocks(D, ms);
    // The Bladelord's Skill (Knight of the White Tower): Engaged with an enemy Hero, he re-rolls a single Duel dice (the lowest of his own)
    for (const side of ['good', 'evil']) for (const k of ms(side).filter(m => m.alive && flag(m, 'bladelord'))) {
      if (!alive(other(side)).some(o => isHero(o) && touching(k, o))) continue;
      const own = D.dice[side].filter(d => d.mid === k.id); if (!own.length) continue;
      const low = own.reduce((a, b) => a.v <= b.v ? a : b), old = low.v, nat = d6();
      low.nat = nat; low.v = Math.max(1, nat - low.pen);
      D.notes.push(`The Bladelord’s Skill: ${nm(k)} re-rolls a ${old} → ${low.v}.`); log(`The Bladelord’s Skill: ${nm(k)} re-rolls a Duel dice (${old} → ${low.v}).`, side);
    }
    G.duel = D;
    aiDuelMight();
    if (!horn && ['good', 'evil'].some(s => !isAI(s))) renderDuel();
    else await resolveDuel();
  });
}
/* Galadriel's locks (Breaking of the Fellowship): three times per game Gimli may re-roll one of his Duel dice. The player is asked, the NPC does it while it loses. */
async function galadrielsLocks(D, ms) {
  for (const side of ['good', 'evil']) for (const h of ms(side).filter(m => m.locks > 0 && !m.fx.transfix)) while (h.locks > 0) {
    if (leader(D) === side) break;
    const own = D.dice[side].filter(d => d.mid === h.id && !d.rr && !doomStop(d)); if (!own.length) break;
    const low = own.reduce((a, b) => a.v <= b.v ? a : b), old = low.v, foe = best(D, other(side)); if (old >= 6) break;
    if (!isAI(side)) {
      const r = await ask(`<h3>Galadriel’s locks</h3><p>${esc(SIDE[side].naam)}’s best dice is <b>${best(D, side)}</b> against <b>${foe}</b>. Shall ${esc(nm(h).split(',')[0])} re-roll his ${old}? He may do so ${h.locks} more time${h.locks > 1 ? 's' : ''} this game.</p>
        <div class="btnrow"><button class="seal" data-v="y">Re-roll the ${old}</button><button data-v="n">Keep it</button></div>`, side);
      if (r.v !== 'y') break;
    }
    const nat = d6(); h.locks--; low.rr = 1; low.nat = nat; low.v = nat === 6 && D.use2h[h.id] ? 6 : Math.max(1, nat - low.pen);
    D.notes.push(`Galadriel’s locks: ${nm(h)} re-rolls a ${old} → ${low.v} (${h.locks} left).`); log(`Galadriel’s locks: ${nm(h)} re-rolls a Duel dice (${old} → ${low.v}; ${h.locks} left).`, side);
  }
}
function aiDuelMight() {
  const D = G.duel; if (!window.AI || D.auto) return;
  for (let k = 0; k < 8; k++) {
    const ld = leader(D), lose = ld ? other(ld) : null;
    if (!lose || !isAI(lose)) break;
    if (!AI.duelMight(lose, D)) break;
    D.notes.push(`The NPC answers with Might for ${SIDE[lose].naam}.`);
  }
}
function best(D, side) { return D.dice[side].length ? Math.max(...D.dice[side].map(d => d.v)) : 0; }
function topF(D, side) {
  const ids = D.f[side].concat(D.f.sup[side]), foes = D.f[other(side)].map(i => G.models[i]).filter(m => m.alive);
  // Invisible: alone in the fight he halves the Fight of the enemies fighting him; with Slip Away (Bilbo) even when friends are there
  const ghost = foes.find(g => g.ringOn && (flag(g, 'slipAway') || (foes.length === 1 && !D.f.sup[other(side)].length)));
  const fv = m => S(m).f + (D.cno && D.cno.has(m.id) ? 1 : 0);
  return Math.max(0, ...ids.map(i => G.models[i]).filter(m => m.alive && !m.paralysed).map(m => ghost && touching(m, ghost) && !flag(m, 'willOfEvil') ? Math.ceil(fv(m) / 2) : fv(m)));
}
function leader(D) { if (D.auto) return D.auto; const g = best(D, 'good'), e = best(D, 'evil'); if (g !== e) return g > e ? 'good' : 'evil'; const fg = topF(D, 'good'), fe = topF(D, 'evil'); if (fg !== fe) return fg > fe ? 'good' : 'evil'; return null; }
function renderDuel(result) {
  const D = G.duel, f = D.f;
  animDice = !D.shown; D.shown = 1;
  const all = ['good', 'evil'].flatMap(s => f[s].concat(f.sup[s]).map(i => G.models[i])), names = shortNames(all);
  const col = side => {
    const list = f[side].map(i => G.models[i]).concat(f.sup[side].map(i => G.models[i])), mx = best(D, side);
    const heroes = !isAI(side) ? list.filter(m => m.alive && isHero(m) && might(m) > 0) : [];
    return `<div class="col ${side}"><h4>${SIDE[side].naam}${D.shielding[side] ? ' <small>shielding</small>' : ''}</h4>
      <div class="big">${D.dice[side].map(d => die(d.v, side, d.v === mx)).join('')}</div>
      <ul class="fighters">${list.map(m => `<li${m.alive ? '' : ' class="dead"'}><span class="who" data-mid="${m.id}">${esc(names[m.id])}</span>${f.sup[side].includes(m.id) ? ' <small>support</small>' : ''}</li>`).join('')}</ul>
      ${result ? '' : heroes.map(m => { const own = D.dice[side].filter(d => d.mid === m.id && !d.seb), top = own.length ? Math.max(...own.map(d => d.v)) : 6;
        return `<button data-might="${m.id}" ${top >= 6 ? 'disabled' : ''} title="${esc(nm(m))}: ${esc(mightTxt(m))}">+1 Might${heroes.length > 1 ? ' · ' + esc(names[m.id]) : ''} <small>(${might(m)} left)</small></button>`; }).join('')}</div>`;
  };
  const lead = leader(D), g = best(D, 'good'), e = best(D, 'evil');
  askOwner = 'any';
  const state = lead ? `<b class="${lead}">${SIDE[lead].naam} leads</b> ${g} – ${e}${g === e ? ' (higher Fight)' : ''}` : `Tie ${g} – ${e}: a roll decides`;
  $('box').innerHTML = `<h3>Duel</h3>
    <div class="cols">${col('good')}<div class="vs">vs</div>${col('evil')}</div>
    ${D.notes.length ? `<ul class="dnotes">${D.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    ${result ? `<div class="res">${result}</div><button id="duelClose" class="seal">Continue</button>`
      : `<p class="state">${state}</p>${['good', 'evil'].some(s => !isAI(s) && s !== lead && f[s].concat(f.sup[s]).some(i => G.models[i].alive && isHero(G.models[i]) && might(G.models[i]) > 0)) ? '<p class="sub">The losing side may still add Might.</p>' : ''}<button id="duelGo" class="seal">Resolve the Duel</button>`}`;
  const wasAnim = animDice; animDice = true;
  $('modal').hidden = false; applyOwner(); ($('duelClose') || $('duelGo')).focus();
  if ((wasAnim || result) && !reduce && !FAST) { const go = $('duelGo') || $('duelClose'); go.disabled = true; setTimeout(() => { go.disabled = false; go.focus(); }, 1100); }
}
$('box').addEventListener('mouseover', e => { const w = e.target.closest('.who'); const id = w ? +w.dataset.mid : null; if (id !== hov) { hov = id; updateRings(); } });
$('box').addEventListener('mouseleave', () => { if (hov != null) { hov = null; updateRings(); } });
$('box').addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t || !G || !G.duel) return;
  if (t.dataset.might != null) {
    const m = G.models[+t.dataset.might], own = G.duel.dice[m.side].filter(d => d.mid === m.id && !d.seb);
    if (!own.length || might(m) < 1) return;
    const top = own.reduce((a, b) => a.v >= b.v ? a : b); if (top.v >= 6) return;
    top.v++; spendMight(m, 1); log(`${nm(m)} spends Might in the Duel.`, m.side); renderDuel();
  } else if (t.id === 'duelGo') {
    const before = G.duel.notes.length; aiDuelMight();
    if (G.duel.notes.length > before) return renderDuel();
    await resolveDuel();
  } else if (t.id === 'duelClose') closeDuel();
});
/* Monstrous Rampage: the Mûmak Tramples again; whoever stops it is a new Combat, and the other winners make their Heroic Combat move */
async function rampageTrample(b, hc) {
  await doTrample(b, 0, 0, { rampage: true, quiet: true });
  const left = (hc || []).filter(id => G.models[id].alive);
  if (left.length) startHcMove(left); else endHcMove();
}
function closeDuel() {
  unfocusFight();
  $('modal').hidden = true; const D = G.duel, hc = D.hcWin; G.duel = null; busy = false;
  if (D.rampage != null && G.models[D.rampage].alive) { rampageTrample(G.models[D.rampage], hc).then(() => { afterAction(); D.done && D.done(); }); return; }
  if (hc) startHcMove(hc);
  else if (D.barge && G.models[D.barge.id].alive) startHcMove([D.barge.id], D.barge.mv, 'Barge');
  afterAction(); D.done && D.done();
}
/* Sense of impending doom (Mouth of Sauron): enemy models within 6″ cannot re-roll a 1 as part of a Duel Roll */
const doomOn = m => alive(other(m.side)).some(e => flag(e, 'impendingDoom') && edge(e, m) <= 6);
const doomStop = d => d.v === 1 && doomOn(G.models[d.mid]);
async function resolveDuel() {
  const D = G.duel, f = D.f, groups = [];
  const ms = side => f[side].map(i => G.models[i]).filter(m => m.alive);
  let win = leader(D), why = '';
  const g = best(D, 'good'), e = best(D, 'evil');
  // Herugrim (Théoden): a tie at his own Fight Value is won without a roll, unless both sides can do so
  const herugrim = s => ms(s).some(m => U(m).melee.herugrim && !m.paralysed && S(m).f === topF(D, s)), her = !win && herugrim('good') !== herugrim('evil');
  if (D.auto) why = 'the Horn of Gondor';
  else if (g !== e) why = `highest dice ${Math.max(g, e)}`;
  else if (her) { win = herugrim('good') ? 'good' : 'evil'; why = 'tie at his own Fight Value: Herugrim'; }
  else if (win) why = `tie, higher Fight (${Math.max(topF(D, 'good'), topF(D, 'evil'))})`;
  else {
    // Bone-breaker (Razgush): an enemy Elf engaged with him, or supporting a model engaged with him, gets no Elven bonus in a drawn roll-off
    const bbFoes = s => ms(other(s)).filter(b => U(b).melee.boneBreaker);
    const engBone = m => { const bs = bbFoes(m.side); if (!bs.length) return false; if (bs.some(b => touching(m, b))) return true; const k = f.supOf && f.supOf[m.id]; return k != null && bs.some(b => touching(G.models[k], b)); };
    const elf = s => ms(s).some(m => elvenArms(m, D.use2h[m.id]) && !D.shielding[s] && !engBone(m));
    const eg = elf('good'), ee = elf('evil'), r = d6();
    if (eg && !ee) { win = r >= 3 ? 'good' : 'evil'; why = `tie, Elven weapon: rolled ${r}`; }
    else if (ee && !eg) { win = r <= 4 ? 'evil' : 'good'; why = `tie, Elven weapon: rolled ${r}`; }
    else { win = r >= 4 ? 'good' : 'evil'; why = `tie, roll-off ${r}`; }
  }
  const lose = other(win), winners = ms(win), losers = ms(lose);
  f.lost = lose;
  // Ruthless Commander: a Corsair Warrior that re-rolled a Duel dice for Delgamar, on a side that lost the Duel, suffers a Strength 2 hit
  if (D.ruthless && D.ruthless.side === lose) { const cw = G.models[D.ruthless.mid]; if (cw && cw.alive) await woundRoll({ src: G.models[D.ruthless.by], str: 2, tgt: cw, noMight: 1, groups, label: `Ruthless Commander: ${nm(cw)} suffers a Strength 2 hit` }); }
  const B = barrierOf(f), held = !!(B && B.safe);   // a defended position
  const contacts = new Map(winners.map(w => [w.id, losers.filter(l => touching(w, l))]));
  const trapped = new Set(), notes = [];
  // Brutal Power Attacks are chosen before anyone Backs Away (Rules Manual p.91)
  const bpa = {}; let ender = null;
  for (const w of winners) {
    if (ender || !isMonster(w) || flag(w, 'warBeast') || w.prone || w.fx.transfix || D.shielding[win] || w.st.knocked || w.st.bpa) continue;
    if (losers.some(l => l.alive && flag(l, 'gondolin') && touching(w, l))) { notes.push(`Armour of Gondolin: ${nm(w)} cannot use a Brutal Power Attack.`); continue; }
    const inHc = held || !!(f.hc && f.hc.includes(w.id)), hurlable = losers.filter(l => S(l).s < S(w).s && !flag(l, 'immovable'));
    const tg0 = losers.filter(l => touching(w, l)), rendable = (tg0.length ? tg0 : losers).filter(l => !l.gear.mithril), mawable = flag(w, 'maw') ? losers.filter(l => !isCav(l) && U(l).base === 25) : [];
    const crushable = tg0.length ? tg0 : losers;
    const opts = (rendable.length ? ['rend'] : []).concat(flag(w, 'crushing') ? ['crush'] : []).concat(inHc ? [] : ['barge']).concat(!inHc && hurlable.length ? ['hurl'] : []).concat(mawable.length ? ['maw'] : []).concat(flag(w, 'momentum') && tg0.length ? ['momentum'] : []).concat(flag(w, 'webBpa') ? ['web'] : []);
    if (!opts.length) continue;
    const ch = isAI(w.side) ? (window.AI && AI.bpa ? AI.bpa(w, rendable, opts, hurlable, f.sup[lose].map(i => G.models[i]).filter(m => m.alive), mawable, losers) : null) : await askBpa(w, rendable, opts, hurlable, mawable, crushable, losers);
    if (!ch) continue;
    w.st.bpa = 1; bpa[w.id] = ch;
    if (ch.k === 'barge' || ch.k === 'hurl') ender = w;
  }
  const hurled = ender && bpa[ender.id].k === 'hurl' ? bpa[ender.id].t : null;
  if (ender && bpa[ender.id].k === 'barge') await doBarge(ender, losers.concat(f.sup[lose].map(i => G.models[i]).filter(m => m.alive)), notes);
  // Adaptive Fighter (Gorbag): he backs one enemy away in the direction he chooses, before the others
  let adapted = null;
  const gorb = !ender && !held && winners.find(w => flag(w, 'adaptive') && w.alive && !w.prone && !w.fx.transfix && !w.st.knocked);
  if (gorb) {
    const cand = losers.filter(l => l.alive && !l.prone && !flag(l, 'immovable') && l !== hurled);
    const pickL = cand.slice().sort((a, b) => (isHero(b) - isHero(a)) || (S(b).f - S(a).f))[0];
    if (pickL) { adapted = pickL; const sp = adaptiveSpot(pickL, gorb);
      if (sp) { doBackAway(pickL, sp, notes); notes.push(`Adaptive Fighter: ${nm(gorb)} drives ${nm(pickL)} back where he chooses.`); log(`Adaptive Fighter: ${nm(gorb)} drives ${nm(pickL)} back.`, win); }
      else { trapped.add(pickL.id); notes.push(`Adaptive Fighter: ${nm(pickL)} has nowhere to go and is Trapped.`); } }
  }
  // the losing player Backs Away each model in turn; one that is boxed in by a fellow loser tries again once that one has moved
  let pending = [];
  const falls = [];   // losers with nowhere to Back Away but over a drop: they fall after the Strikes
  if (held) for (const l of losers) if (l.prone) { trapped.add(l.id); notes.push(`${nm(l)} is Prone and counts as Trapped.`); }
  for (const l of (held || ender && !hurled ? [] : losers.filter(l => l !== hurled && l !== adapted))) {
    // two Immovable models (War Beasts, Smaug…): the smaller one Backs Away; same size, a D6: 1-3 Evil's, 4+ Good's
    const big = flag(l, 'immovable') && winners.find(w => flag(w, 'immovable') && touching(w, l));
    if (big) {
      let mover = footBase(l) < footBase(big) ? l : footBase(big) < footBase(l) ? big : null;
      if (!mover) { const r = d6(); mover = (r <= 3 ? 'evil' : 'good') === l.side ? l : big; groups.push({ label: 'Immovable Objects of one size: who Backs Away? (1-3 Evil, 4+ Good)', side: 'n', dice: [r], ok: true, res: nm(mover) }); }
      const sp = backAwaySpot(mover, mover === l ? winners : [l], { noMakeWay: true }) || backAwaySpot(mover, mover === l ? winners : [l]);
      if (sp) doBackAway(mover, sp, notes); notes.push(`${nm(l)} and ${nm(big)} are both Immovable: ${nm(mover)} Backs Away.`);
      continue;
    }
    if (flag(l, 'immovable')) {
      // Immovable Object: he never Backs Away and is never Trapped; those fighting him Back Away instead
      notes.push(`${nm(l)} is an Immovable Object: he does not Back Away, and his opponents step back instead.`);
      for (const w of winners.filter(w => touching(w, l) && !w.prone)) { const sp = backAwaySpot(w, [l]); if (sp) doBackAway(w, sp, notes); }
      continue;
    }
    // Resolute Fighter (Ingold, Minas Tirith): a loser near Ingold does not Back Away; his opponent Backs Away instead
    if (!held && !ender && resoluteFighter(l)) {
      const wouldTrap = !backAwaySpot(l, winners);
      notes.push(`Resolute Fighter: ${nm(l)} does not Back Away; the enemy Backs Away instead.`);
      for (const w of winners.filter(w => touching(w, l) && !w.prone)) { const sp = backAwaySpot(w, [l]); if (sp) doBackAway(w, sp, notes); }
      if (wouldTrap) { trapped.add(l.id); notes.push(`${nm(l)} would be Trapped: double Strikes.`); }
      continue;
    }
    if (l.prone) { trapped.add(l.id); notes.push(`${nm(l)} is Prone and counts as Trapped.`); continue; }
    pending.push(l);
  }
  for (let moved = true; pending.length && moved;) {
    moved = false;
    for (const l of pending.slice()) {
      const sp = await pickBackAway(l, winners, { noMakeWay: true });
      if (sp) { doBackAway(l, sp, notes); pending.splice(pending.indexOf(l), 1); moved = true; }
    }
  }
  for (const l of pending) {
    const sp = await pickBackAway(l, winners);
    if (sp) doBackAway(l, sp, notes);
    else if (flag(l, 'agility')) notes.push(`${nm(l)} cannot Back Away, but Preternatural Agility: he never counts as Trapped.`);
    else if (dropSpot(l, winners)) { falls.push({ l, sp: dropSpot(l, winners) }); notes.push(`${nm(l)} has nowhere to Back Away but over the edge: he will fall once the Strikes are made.`); }
    else { trapped.add(l.id); notes.push(`${nm(l)} cannot Back Away and is Trapped: double Strikes.`); log(`${nm(l)} cannot Back Away and is Trapped.`, l.side); }
  }
  G.ver++;
  if (ender) {
    for (const w of winners) if (bpa[w.id] && w !== ender) await doBpaStrike(w, bpa[w.id], groups, notes);
    if (hurled) await doHurl(ender, hurled, lose, notes, groups);
    else { const n = d3() + 3; D.hcWin = null; D.barge = { id: ender.id, mv: n }; notes.push(`${nm(ender)} Barges: the enemy is thrown back 3″, and ${nm(ender)} may now move ${n}″ (D3+3) and even charge again.`); }
    await finalBlows(f, groups, notes);
    f.done = 1;
    log(`${SIDE[win].naam} wins the Duel (${why}).`, win);
    tray('Duel', groups);
    return finishDuel(win, why, notes, groups);
  }
  // a Cavalry model that is knocked Prone is Knocked Flying: its rider takes a Strength 3 hit (see below)
  const mounted = losers.filter(l => l.alive && isCav(l) && !l.prone).map(l => l.id);
  // no Knock to the Ground against a model defending a Barrier (Cavalry Charge, Rules Manual)
  const cav = !held && winners.find(m => cavCharging(m, losers));
  if (cav) for (const l of losers) if (!isMonster(l) && S(l).s < 6 && !l.prone && kwHas(l, 'Infantry') && !flag(l, 'immovable')) { knockDown(l); if (!l.prone) continue; trapped.add(l.id); notes.push(`${nm(l)} is knocked Prone by ${nm(cav)}'s charge (Knock to the Ground, Rules Manual p.73): Strikes against it are doubled.`); }
  const mc = winners.find(m => flag(m, 'monstrousCharge') && m.st.charged);
  if (mc) for (const l of losers) if (S(l).s < S(mc).s && !l.prone && !flag(l, 'immovable')) { knockDown(l); if (!l.prone) continue; trapped.add(l.id); notes.push(`${nm(l)} is knocked to the ground by ${nm(mc)} (Monstrous Charge).`); }
  // Irresistible Force: a War Beast that Trampled into this fight and wins it knocks Prone every loser with Strength up to its own
  const irr = winners.find(w => flag(w, 'warBeast') && w.st.charged);
  if (irr) for (const l of losers) if (l.alive && S(l).s <= S(irr).s && !l.prone && !flag(l, 'immovable')) { knockDown(l); if (l.prone) { trapped.add(l.id); notes.push(`${nm(l)} is knocked Prone by ${nm(irr)} (Irresistible Force).`); } }
  // Knocked Flying (Thrown Rider Table): a rider knocked Prone by Monstrous Charge, Irresistible Force... takes one Strength 3 hit
  for (const id of mounted) { const l = G.models[id]; if (l.alive && l.prone && !isCav(l)) await woundRoll({ str: 3, tgt: l, noMight: 1, groups, label: `Knocked Flying S3 → ${nm(l)}` }); }
  // "Let's put a maggot hole in your belly": Grishnákh alone (no supporters) knocks one 25mm enemy Prone on a 4+
  const gri = winners.find(w => flag(w, 'maggotHole') && w.alive && !w.prone && !w.fx.transfix && !w.st.knocked);
  if (gri && winners.length === 1 && !f.sup[win].some(i => G.models[i].alive) && !D.shielding[win]) {
    const pool = losers.filter(l => l.alive && !l.prone && !isCav(l) && U(l).base === 25);
    if (pool.length) {
      let t = pool[0];
      if (pool.length > 1) {
        if (isAI(win)) t = pool.slice().sort((a, b) => (isHero(b) - isHero(a)) || (b.w - a.w) || (S(b).f - S(a).f))[0];
        else t = G.models[+(await ask(`<h3>A maggot hole in your belly</h3><p>Which enemy does ${esc(nm(gri).split(',')[0])} try to knock down (4+)?</p><div class="btnrow col">${whoBtns(pool)}</div>`, win)).v] || t;
      }
      const r = d6(), ok = r >= 4;
      groups.push({ label: `“Let’s put a maggot hole in your belly”: ${nm(t)} (4+)`, side: win, dice: [r], ok, res: ok ? 'knocked Prone' : 'stays up' });
      if (ok) { knockDown(t); if (t.prone) trapped.add(t.id); notes.push(`${nm(gri)} knocks ${nm(t)} to the ground: Strikes against it are doubled.`); log(`${nm(gri)} knocks ${nm(t)} to the ground.`, win); }
    }
  }
  // The Lure of Wealth (the Golden King): having lost the Duel he may spend a Will point; then no enemy may strike him in this fight
  const lured = new Set();
  if (!D.shielding[win]) for (const l of losers) {
    if (!l.alive || !flag(l, 'lure') || will(l) < 1) continue;
    const go = isAI(l.side) ? true : (await ask(`<h3>${esc(nm(l))}: The Lure of Wealth</h3><p>He lost the Duel. Spend a Will point (${will(l)} left) so that no enemy may make Strikes against him in this fight?</p><div class="btnrow"><button class="seal" data-v="y">Spend a Will point</button><button data-v="n">No</button></div>`, l.side)).v === 'y';
    if (!go) continue;
    spendWill(l, 1); lured.add(l.id); notes.push(`The Lure of Wealth: no Strikes may be made against ${nm(l)}.`); log(`The Lure of Wealth: ${nm(l)} spends a Will point; no one strikes him in this fight.`, l.side);
  }
  // Broken Mind (Denethor): his own army makes no Strikes against him
  for (const l of losers) if (ownFriend(win, l)) { lured.add(l.id); notes.push(`Broken Mind: ${nm(l)} is still a friend, so nobody strikes him.`); }
  if (lured.size) for (const [k, v] of contacts) contacts.set(k, v.filter(l => !lured.has(l.id)));
  const sl = losers.filter(l => !lured.has(l.id));   // the losers that may be struck
  // Frying Pan (Sam): instead of his Strikes he may hit one enemy Infantry model in the Combat (not a Monster); on a 4+ it cannot Move next turn
  const panned = new Set();
  if (!D.shielding[win]) for (const w of winners) {
    if (!flag(w, 'fryingPan') || !w.alive || w.prone || w.fx.transfix || w.st.knocked || bpa[w.id]) continue;
    const pool = losers.concat(f.sup[lose].map(i => G.models[i])).filter(l => l.alive && !isCav(l) && !isMonster(l) && kwHas(l, 'Infantry')); if (!pool.length) continue;
    const t = isAI(win) ? (window.AI && AI.fryingPan ? AI.fryingPan(w, pool, sl) : null)
      : G.models[+(await ask(`<h3>Frying Pan</h3><p>${esc(nm(w))} may use his Frying Pan instead of making Strikes: on a 4+ the enemy cannot Move during the following turn.</p><div class="btnrow col"><button class="seal" data-v="-1">Make Strikes</button>${whoBtns(pool)}</div>`, win)).v] || null;
    if (!t) continue;
    panned.add(w.id);
    const r = d6(), ok = r >= 4;
    groups.push({ label: `Frying Pan: ${nm(t)} (4+)`, side: win, dice: [r], ok, res: ok ? 'stunned' : 'no effect' });
    if (ok) { t.stunT = G.turn + 1; notes.push(`${nm(w)} stuns ${nm(t)} with his Frying Pan: it cannot Move next turn.`); log(`${nm(w)} stuns ${nm(t)} with his Frying Pan.`, win); }
  }
  // Morgul Blade: once per game, declared before Strikes; all Strikes go to one enemy, a Wound slays it outright
  const mblade = {};
  if (!D.shielding[win]) for (const w of winners) {
    if (!w.gear.morgulBlade || w.morgulUsed || !w.alive || w.prone || w.fx.transfix || w.st.knocked || bpa[w.id]) continue;
    const tg = ((contacts.get(w.id) || []).length ? contacts.get(w.id) : sl).filter(x => x.alive); if (!tg.length) continue;
    let t = null;
    if (isAI(win)) t = window.AI && AI.morgulBlade ? AI.morgulBlade(w, tg, trapped) : null;
    else { const q = await ask(`<h3>Morgul Blade</h3><p>${esc(nm(w))} may draw the Morgul Blade (once per game). All his Strikes go to one enemy${isCav(w) ? ', with the rider’s Strength and Attacks' : ''}; a Wound that is not prevented slays it outright.</p><div class="btnrow col">${tg.map(o => `<button data-v="${o.id}">${esc(nm(o))} · ${o.w} Wound${o.w > 1 ? 's' : ''}${trapped.has(o.id) ? ' · Trapped' : ''}</button>`).join('')}<button class="seal" data-v="n">Keep it sheathed</button></div>`, win); t = q.v === 'n' ? null : G.models[+q.v] || null; }
    if (!t) continue;
    mblade[w.id] = t.id; w.morgulUsed = 1;
    notes.push(`${nm(w)} strikes ${nm(t)} with the Morgul Blade: a Wound slays outright.`); log(`${nm(w)} draws the Morgul Blade against ${nm(t)}.`, win);
  }
  // Defend the White City! (Irolas): if he shielded and wins the Combat, he makes a single Strike against one enemy model that was involved in it
  const dwc = {};
  if (D.shielding[win]) for (const w of winners) {
    if (!flag(w, 'defendWhiteCity') || !w.alive || w.prone || w.fx.transfix || w.st.knocked || bpa[w.id]) continue;
    const tg = ((contacts.get(w.id) || []).length ? contacts.get(w.id) : sl).filter(x => x.alive); if (!tg.length) continue;
    let t = null;
    if (isAI(win)) t = tg.slice().sort((a, b) => (trapped.has(b.id) - trapped.has(a.id)) || (a.w - b.w))[0];
    else { const q = await ask(`<h3>Defend the White City!</h3><p>${esc(nm(w))} shielded without a shield. If he wins the Combat, he makes a single Strike against one enemy model that was involved in it.</p><div class="btnrow col">${tg.map(o => `<button data-v="${o.id}">${esc(nm(o))} · ${o.w} Wound${o.w > 1 ? 's' : ''}</button>`).join('')}</div>`, win); t = G.models[+q.v] || null; }
    if (!t) continue;
    dwc[w.id] = t.id;
    notes.push(`${nm(w)} makes a single Strike against ${nm(t)} (Defend the White City!).`); log(`${nm(w)} defends the White City: one Strike against ${nm(t)}.`, win);
  }
  // over a Barrier: an In The Way Test for every Strike of the attacker and of those who support him
  const pastBarrier = async (w, t) => {
    if (!held || w.side !== B.a.side) return true;
    let r = d6(); if (r < 4) r = await askMight(w, r, 4, 'In The Way Test');
    groups.push({ label: `In The Way: ${nm(w)} → ${nm(t)} (4+)`, side: w.side, dice: [r], ok: r >= 4, res: r >= 4 ? 'past the barrier' : 'hits the barrier' });
    return r >= 4;
  };
  // the winning player chooses whom each model strikes
  const aim = {}, autoPick = (tg) => strikable(tg).sort((a, b) => (trapped.has(b.id) - trapped.has(a.id)) || (a.w - b.w))[0];
  if (!D.shielding[win]) {
    const list = [];
    for (const w of winners) {
      if (w.prone || !w.alive || w.fx.transfix || w.st.knocked || bpa[w.id] || mblade[w.id] != null || panned.has(w.id)) continue;
      const tg = strikable((contacts.get(w.id) || []).length ? contacts.get(w.id) : sl);
      if (tg.length > 1) list.push({ m: w, tg });
    }
    for (const id of f.sup[win]) { const sp = G.models[id], tg = strikable(sl); if (sp.alive && tg.length > 1) list.push({ m: sp, tg, sup: 1 }); }
    // the NPC spreads or focuses its Strikes where they slay the most, the player chooses by hand
    if (list.length && isAI(win)) { if (window.AI && AI.strikeAim) Object.assign(aim, AI.strikeAim(list, trapped, win) || {}); }
    else if (list.length) Object.assign(aim, await askStrikes(list, trapped, autoPick, win));
  }
  for (const w of winners) {
    if (w.prone) { w.prone = 0; setProne(w); notes.push(`${nm(w)} stands up instead of striking.`); continue; }
    if (!w.alive || w.fx.transfix || (D.shielding[win] && dwc[w.id] == null) || w.st.knocked || panned.has(w.id)) continue;
    const tg = (contacts.get(w.id) || []).length ? contacts.get(w.id) : sl;
    /* Goblin Crew (Catapult Troll): after its Strikes D6 more at Strength 3, at the enemy it was aimed at and then at the easiest one left */
    const goblinCrew = async () => {
      if (!flag(w, 'goblinCrew') || !w.alive || !strikable(tg).length) return;
      const n = d6(); groups.push({ label: `Goblin Crew: ${n} more Strike${n > 1 ? 's' : ''} at Strength 3`, side: w.side, dice: [n] });
      for (let i = 0; i < n; i++) {
        const t = tg.find(x => x.id === aim[w.id] && x.alive) || autoPick(tg); if (!t) break;
        for (let k = 0; k < (trapped.has(t.id) ? 2 : 1) && t.alive; k++) if (await pastBarrier(w, t)) await woundRoll({ src: w, str: 3, tgt: t, part: isCav(t) ? easier(3, t) : 'rider', noMight: 1, strike: 1, groups, label: `Goblin Crew → ${nm(t)}` });
      }
    };
    if (bpa[w.id]) { await doBpaStrike(w, bpa[w.id], groups, notes); await goblinCrew(); continue; }
    let str = S(w).s; const ud = U(w).melee, mb = mblade[w.id] != null ? G.models[mblade[w.id]] : null;
    if (mb && isCav(w)) str = U(w).stats[3] - (w.withered || 0);   // the Morgul Blade uses the rider's Strength
    if (ud.glamdring) str++;
    if (w.gear.sting) str++;
    if (w.fx.hstrength) str = Math.min(10, str * 2);
    if (w.fx.bladewrath) str = 6;
    if (flag(w, 'gauntlets')) str = 10;   // Metal Gauntlets (Catapult Troll)
    const mod = D.use2h[w.id] ? 1 : 0;
    const natReroll = !!w.fx.forFrodo || (!!passOn(w) && w.pass.uid === 'pippin') || ((kwHas(w, 'Dunland') || w.uid === 'oathmaker') && alive('evil').some(o => o.uid === 'saruman') && G.sides.evil.key === 'WH')
      || (flag(w, 'twin') && alive(w.side).some(o => o.uid === flag(w, 'twin') && edge(o, w) <= 3));
    const friendRe = flag(w, 'friendOf') && alive(w.side).some(o => o.uid === flag(w, 'friendOf') && edge(o, w) <= 3);
    const horseRe = kwHas(w, 'Dunland') && alive(w.side).some(o => flag(o, 'goForHorse') && edge(o, w) <= 3);
    let attacks = mb && isCav(w) ? U(w).stats[5] : S(w).a;
    if (ud.type === 'gimli' && !D.use2h[w.id]) attacks = 3;
    if (ud.type === 'twin' && D.twin && D.twin[w.id] === 'three') attacks = 3;
    if (!held && cavCharging(w, losers)) attacks++;
    if (flag(w, 'monstrousCharge') && w.st.charged) attacks++;
    if (losers.some(t => touching(w, t) && chalFoe(w, t))) attacks++;
    if (flag(w, 'whirl') && D.dice[win].some(d => d.mid === w.id && d.nat === 6)) { attacks *= 2; notes.push(`Whirl of Blades: ${nm(w)} rolled a natural 6 and strikes twice as often.`); log(`Whirl of Blades: ${nm(w)} strikes twice as often.`, w.side); }
    if (dwc[w.id] != null) attacks = 1;
    const pick = () => { if (mb) return mb.alive ? mb : null; if (dwc[w.id] != null) return G.models[dwc[w.id]].alive ? G.models[dwc[w.id]] : null; const a = aim[w.id] != null ? tg.find(x => x.id === aim[w.id] && x.alive) : null; return a || autoPick(tg); };
    const first = pick();
    if (first && trapped.size) notes.push(`${nm(w)}: ${attacks} Attack${attacks > 1 ? 's' : ''} – each one is aimed at one model, with two To Wound rolls if it is Prone or Trapped.`);
    const strikeAt = async (t, free, seb) => {
        if (!await pastBarrier(w, t)) return;
        if (seb) return woundRoll({ src: w, str: 1, tgt: t, part: isCav(t) ? easier(1, t) : 'rider', noMight: 1, strike: 1, groups, label: `Sebastian → ${nm(t)}` });
        const part = isCav(t) ? easier(str, t) : 'rider';
        let m2 = mod;
        m2 += hatredOf(w, t);
        if (flag(w, 'countGimli') && alive('good').some(o => o.uid === 'legolas') && w.kills < (G.models.find(o => o.uid === 'legolas') || { kills: 0 }).kills) m2++;
        m2 += lorienMod(w) + allianceMod(w, t) + (chalFoe(w, t) ? 1 : 0) + (w.fx.callous ? 1 : 0) + scoutsMod(w, f);
        if (flag(w, 'backstab') && trapped.has(t.id)) m2++;
        if (w.st.mindless) m2++;   // Mindless Killers: +1 To Wound with Strikes, and failed rolls are re-rolled
        if (hordesOfMordor(w, f, win)) m2++;
        const vsMount = part === 'mount', ancient = [].concat(flag(w, 'ancientEnemies') || []).some(k => kwHas(t, k));   // a flag may name one race or several (Ancient Enemies (Dwarf)(Elf))
        if (vsMount && w.gear.pike && t.st.charged) m2++;   // Pike (p.79): +1 To Wound against the Mount of a Cavalry model that Charged
        // Captain of the Citadel Guard (Irolas, Minas Tirith): friendly Citadel Guard within 3" of Irolas get +1 To Wound in Strikes
        if (w.uid === 'citadel_guard' && alive(w.side).some(o => o.uid === 'irolas' && edge(o, w) <= 3 + 1e-6)) { m2++; if (!groups.some(g => g.label && g.label.startsWith('Captain of the Citadel Guard'))) groups.push({ label: `Captain of the Citadel Guard: Irolas is near, +1 To Wound`, side: w.side, dice: [] }); }
        // Son of Gondor (Boromir, Minas Tirith): +1 To Wound in a turn in which he Charges
        if (flag(w, 'sonOfGondor') && w.st.charged) { m2++; if (!groups.some(g => g.label && g.label.startsWith('Son of Gondor'))) groups.push({ label: `Son of Gondor: ${nm(w)} charged, +1 To Wound`, side: w.side, dice: [] }); }
        await woundRoll({ src: w, str, tgt: t, part, iAmTheMaster: await chooseMaster(w, t), mod: m2, once: lordWest(D, w) || hoardOnce(D, w), natReroll: ancient || natReroll || hurinGuarded(w) || !!w.gear.lorienGuard || stanceRe(w) || (vsMount && flag(w, 'slayHorses') && isCav(w)) || allianceRe(w, f), failReroll: friendRe || (w.uid === 'faramir' && (!!G.sides[w.side].broken || brokenNow(w.side))) || !!w.fx.enchant || (vsMount && horseRe) || !!(D.unh && D.unh[w.id]) || flag(w, 'venom') || flag(w, 'baneKings') || !!w.st.mindless || orcTime(w), strike: 1,
          cleave: !!flag(w, 'cleave'), bane: baneOf(w, D.use2h[w.id]) && kwHas(t, baneOf(w, D.use2h[w.id])) ? baneOf(w, D.use2h[w.id]) : null, anduril: ud.anduril, guthwine: ud.guthwine, trollSpear: !!w.gear.trollSpear, mighty: !!(w.gear.club || ((w.gear.flail || flag(w, 'whiteSword')) && D.use2h[w.id])), morgul: !!mb, groups, label: `${nm(w)}${mb ? ' (Morgul Blade)' : ''} → ${vsMount ? MOUNTS[t.mount.key].naam : nm(t)}${free ? ' (free Strike)' : ''}` });
        // Crushing Club and Stone Flail: remember whom they struck, for the end of the Combat (afterStrikes)
        if (t.alive && (w.gear.club || (w.gear.flail && D.use2h[w.id]))) (w.st.struck = w.st.struck || []).push(t.id);
    };
    for (let i = 0; i < attacks; i++) {
      const t = pick(); if (!t) break;
      const n = trapped.has(t.id) ? 2 : 1;
      // Rules Manual p.52: a Strike against a Trapped model is two To Wound rolls against that same model. If the first
      // roll slays it, the second is lost: it never goes to another model, so a model slays at most one enemy per Attack.
      for (let k = 0; k < n && t.alive; k++) {
        await strikeAt(t);
        // Monsters in Combat (Rules Manual p.89): a Strike that slays gives one free Strike against each model that was Supporting the slain one
        if (t.alive || !w.alive || !isMonster(w) || flag(w, 'warBeast')) continue;
        for (const s of f.sup[lose].filter(id => (f.supOf || {})[id] === t.id).map(id => G.models[id]).filter(o => o.alive)) {
          log(`${nm(w)} strikes on at ${nm(s)}, who was supporting ${nm(t)}.`, w.side);
          await strikeAt(s, 1);
        }
      }
    }
    await goblinCrew();
    if (flag(w, 'sebastian') && w.alive) { const t = pick(); if (t) for (let k = 0, n = trapped.has(t.id) ? 2 : 1; k < n && t.alive; k++) await strikeAt(t, 0, 1); }   // Sebastian: one more Strike at Strength 1
  }
  for (const id of f.sup[win]) {
    const s = G.models[id]; if (!s.alive || D.shielding[win]) continue;
    const t = (aim[id] != null && G.models[aim[id]].alive ? G.models[aim[id]] : null) || strikable(sl).sort((a, b) => a.w - b.w)[0]; if (!t) break;
    if (!await pastBarrier(s, t)) continue;
    const nT = trapped.has(t.id) ? 2 : 1;   // Rules Manual p.51: a Trapped model takes two To Wound rolls per Strike, the Supporting spear's single Strike included
    for (let k = 0; k < nT && t.alive; k++) await woundRoll({ src: s, str: s.fx.bladewrath ? 6 : S(s).s, tgt: t, part: isCav(t) ? easier(S(s).s, t) : 'rider', mod: hatredOf(s, t) + lorienMod(s) + allianceMod(s, t) + (s.fx.callous ? 1 : 0) + scoutsMod(s, f), natReroll: !!s.gear.lorienGuard || allianceRe(s, f) || stanceRe(s), failReroll: !!s.fx.enchant || flag(s, 'venom') || flag(s, 'baneKings') || orcTime(s), cleave: !!flag(s, 'cleave'), bane: baneOf(s) && kwHas(t, baneOf(s)) ? baneOf(s) : null, strike: 1, groups, label: `${nm(s)} (support) → ${nm(t)}` });
  }
  // pushed over the edge of a drop (Rules Manual p.33-34): the Strikes came first, now the model falls (p.17)
  for (const { l, sp } of falls) {
    if (!l.alive) continue;
    doBackAway(l, { x: sp.x, z: sp.z, mw: [] }, notes);
    const n = 1 + Math.max(0, Math.floor(sp.drop - l.height));
    log(`${nm(l)} falls over the edge (${n} Strength 3 hit${n > 1 ? 's' : ''}).`, l.side);
    for (let i = 0; i < n && l.alive; i++) await woundRoll({ str: 3, tgt: l, noMight: 1, groups, label: `Falling S3 → ${nm(l)}` });
    if (l.alive) { l.prone = 1; setProne(l); G.ver++; }
  }
  await flushThrown(groups);   // a rider knocked over before Strikes loses his Strikes at once
  await afterStrikes(f, win, trapped, groups, notes);
  // Beorn's Fury (Radagast's Alliance): he killed every model he was Engaged in Combat with
  for (const b of winners.filter(w => w.alive && armyOf(w) === 'RA' && ['beorn', 'beorn_bear'].includes(w.uid))) {
    const foes = contacts.get(b.id) || [];
    if (foes.length && foes.every(o => !o.alive && o.slayer === b.id)) { b.fury = G.turn; notes.push(`Beorn’s Fury: ${nm(b)} may declare a free Heroic Move next turn.`); log(`Beorn’s Fury: ${nm(b)} killed everyone he fought and may declare a free Heroic Move next turn.`, b.side); }
  }
  await flushThrown(groups);
  // Trapped (Rules Manual, Trapped section): once the Strikes are made, a Trapped model that is still alive is slightly separated
  // from the enemies touching it, so they are no longer in base contact. The enemy moves, the Trapped model stays where it is.
  for (const id of trapped) { const t = G.models[id]; if (!t || !t.alive) continue;
    for (const w of winners.filter(w => w.alive && touching(w, t))) separateSlightly(w, t); }
  await finalBlows(f, groups, notes);
  if (B && B.a.alive) await afterBarrier(B, notes);
  f.done = 1;
  let hcWin = null;
  // Rules Manual, Heroic Combat section: the winning side must have a Hero who declared Heroic Combat in this fight; War Beasts (and Chariots) never move
  // on it, and a model that already had its Heroic Combat move this turn may fight again but not move.
  const hcHero = f.hc ? f.hc.map(id => G.models[id]).find(h => h.alive && h.side === win) : null;
  if (hcHero && losers.every(l => !l.alive)) { hcWin = winners.filter(w => w.alive && !w.st.visage && !flag(w, 'warBeast') && w.st.hcMoved !== G.turn && (!hcHero.ringOn || w.id === hcHero.id)).map(w => w.id);
    if (!hcWin.length) hcWin = null;   // every winner already had a Heroic Combat move this turn: nobody moves
    if (hcWin) { notes.push('Heroic Combat succeeds: the winners may move or charge again.');
      for (const id of hcWin) { const o = G.models[id]; o.st.hcMoved = G.turn; if (flag(o, 'cunningMind') && id !== hcHero.id) { o.st.cunning = 0; await cunningMind(o, 'gains from a friend’s Heroic Combat'); } } } }
  // Sam's Let him go (Fellowship): a successful Heroic Combat sends him to Frodo's Combat instead of the usual Heroic Combat move
  const join = f.letGo != null && hcHero ? JOIN_COMBAT.find(J => J.uid === hcHero.uid) : null;
  if (hcWin && join) { notes.push(`${join.rule}: ${nm(hcHero)} makes his Move to join the Combat of ${nm(G.models[f.letGo])}.`); await letHimGo(hcHero, f.letGo); hcWin = hcWin.filter(id => id !== hcHero.id); if (!hcWin.length) hcWin = null; }   // the other winners move as in any Heroic Combat
  D.hcWin = hcWin;
  // Monstrous Rampage (Harad): the Mûmak itself is affected by the Heroic Combat its rider declared, so it Tramples again
  const ramp = f.hc ? f.hc.map(id => G.models[id]).find(h => h.alive && h.side === win && h.st.rampage && h.on != null && G.models[h.on].alive && winners.includes(G.models[h.on])) : null;
  if (ramp && losers.every(l => !l.alive)) { D.rampage = ramp.on; notes.push(`Monstrous Rampage: ${nm(G.models[ramp.on])} Tramples on, straight ahead.`); }
  log(`${SIDE[win].naam} wins the Duel (${why}).`, win);
  tray('Duel', groups);
  return finishDuel(win, why, notes, groups);
}
/* once the Strikes over a Barrier are done: the attacker Backs Away, whoever won; if the defender is slain he may cross and take his place */
async function afterBarrier(B, notes) {
  const { a, d } = B;
  if (d.alive) {
    if (!B.safe || a.prone || flag(a, 'immovable')) return;
    const sp = backAwaySpot(a, [d]); if (sp) { doBackAway(a, sp, notes); notes.push(`${nm(a)} Backs Away from the defended position.`); }
    G.ver++; return;
  }
  if (!B.cross || a.prone || a.fx.transfix || a.st.knocked || flag(a, 'warBeast') || blockedAt(B.x, B.z, a, 0)) return;
  if (!isAI(a.side) && (await ask(`<h3>Cross over?</h3><p>${esc(nm(d))} is slain. ${esc(nm(a))} may cross and take the place he defended.</p><div class="btnrow"><button class="seal" data-v="y">Cross over</button><button data-v="n">Stay here</button></div>`, a.side)).v !== 'y') return;
  const x0 = a.x, z0 = a.z; a.x = B.x; a.z = B.z; animPath(a, [[x0, z0], [a.x, a.z]]); G.ver++;
  notes.push(`${nm(a)} crosses and takes the place of ${nm(d)}.`); log(`${nm(a)} crosses over and takes the place of ${nm(d)}.`, a.side);
}
/* Brutal Power Attacks that replace a model's Strikes without ending the fight: Rend, Gaping Maw, Unstoppable Momentum */
async function doBpaStrike(w, ch, groups, notes) {
  if (ch.k === 'rend') return doRend(w, ch.t, groups);
  if (ch.k === 'crush') return doCrush(w, ch.t, groups);
  if (ch.k === 'maw') return doMaw(w, ch.t, groups, notes);
  if (ch.k === 'momentum') return doMomentum(w, groups, notes);
  if (ch.k === 'web') return doWeb(w, ch.t, groups, notes);
}
/* Caught in a Web (Shelob): instead of Strikes, one enemy of the Combat suffers a Strength 8 hit and, if it survives, is Paralysed
   (it does not recover just because Shelob is gone) */
async function doWeb(w, t, groups, notes) {
  if (!t || !t.alive || !w.alive) return;
  log(`${nm(w)} wraps ${nm(t)} in her web.`, w.side);
  await woundRoll({ src: w, str: 8, tgt: t, part: 'rider', groups, label: `Caught in a Web S8 → ${nm(t)}` });
  if (t.alive && !t.paralysed) { paralyse(t); notes.push(`Caught in a Web: ${nm(t)} is Paralysed.`); }
}
/* Gaping Maw: one enemy on a 25mm base suffers a Wound on a 2+; if not prevented it is swallowed whole and the Drake heals a Wound */
async function doMaw(w, t, groups, notes) {
  if (!t || !t.alive || !w.alive) return;
  const r = d6(), ok = r >= 2;
  groups.push({ label: `Gaping Maw: ${nm(w)} → ${nm(t)} (2+)`, side: w.side, dice: [r], ok, res: ok ? 'a Wound' : 'misses' });
  log(`${nm(w)} snaps at ${nm(t)} with its Gaping Maw${ok ? '' : ', and misses'}.`, w.side);
  if (!ok) return;
  await wound(t, 'rider', w, groups, { slay: 1 });
  if (!t.alive) { notes.push(`${nm(t)} is swallowed whole by ${nm(w)}.`); if (w.alive && w.w < w.wMax) { w.w++; log(`${nm(w)} regains a Wound.`, w.side); } }
}
/* Unstoppable Momentum: a Strength 9 hit on every enemy Smaug is Engaged with (a Cavalry model: rider and Mount) */
async function doMomentum(w, groups, notes) {
  const foes = alive(other(w.side)).filter(o => touching(o, w));
  log(`${nm(w)} crashes through his foes with Unstoppable Momentum.`, w.side);
  notes.push(`Unstoppable Momentum: a Strength 9 hit on ${foes.length} enem${foes.length === 1 ? 'y' : 'ies'}.`);
  for (const o of foes) {
    const cav = isCav(o);
    await woundRoll({ src: w, str: 9, tgt: o, groups, noMight: 1, label: `Unstoppable Momentum S9 → ${nm(o)}` });
    if (cav && o.alive && isCav(o)) await woundRoll({ src: w, str: 9, tgt: o, part: 'mount', groups, noMight: 1, label: `Unstoppable Momentum S9 → ${MOUNTS[o.mount.key].naam}` });
  }
}
/* after the Strikes: Callous Leadership takes its toll, a Trapped Cave Drake lashes out, the Dweller in the Dark feeds */
/* step a model straight away from one it touches, the least that breaks base contact (up to 1″); if nothing clear, it stays */
function separateSlightly(w, t) {
  const x0 = w.x, z0 = w.z, dx = w.x - t.x, dz = w.z - t.z, L = Math.hypot(dx, dz) || 1;
  for (let s = .05; s <= 1 + 1e-6; s += .05) {
    const x = x0 + dx / L * s, z = z0 + dz / L * s;
    if (blockedAt(x, z, w, 1)) break;
    w.x = x; w.z = z;
    if (!touching(w, t)) { G.ver++; return true; }
  }
  w.x = x0; w.z = z0; return false;
}
async function afterStrikes(f, win, trapped, groups, notes) {
  const lose = other(win);
  // Crushing Club (Gundabad Troll): a model struck and not slain is knocked Prone on a 3+; Stone Flail (Azog): always
  for (const id of f[win]) {
    const w = G.models[id]; if (!w.st.struck) continue;
    const hit = [...new Set(w.st.struck)].map(i => G.models[i]).filter(o => o.alive && !o.prone); w.st.struck = null;
    for (const o of hit) {
      let ok = true;
      if (w.gear.club) { const r = d6(); ok = r >= 3; groups.push({ label: `Crushing Club: ${nm(o)} (3+)`, side: win, dice: [r], ok, res: ok ? 'knocked Prone' : 'keeps standing' }); }
      if (!ok) continue;
      notes.push(`${w.gear.club ? 'Crushing Club' : 'Stone Flail'}: ${nm(o)} is knocked Prone.`); await knockOver(o, groups, w);
    }
  }
  for (const side of ['good', 'evil']) for (const id of f[side]) if (G.models[id].st.flail) G.models[id].st.flail = 0;
  for (const id of f[win].concat(f.sup[win])) {
    const v = G.models[id]; if (!v.st.venom) continue;
    const hit = [...new Set(v.st.venom)].map(i => G.models[i]).filter(o => o.alive); v.st.venom = null;
    if (!hit.length) continue;
    let t = hit[0];
    if (hit.length > 1) {
      if (isAI(win)) t = hit.slice().sort((a, b) => isHero(b) - isHero(a) || a.w - b.w)[0];
      else t = G.models[+(await ask(`<h3>Venom</h3><p>Choose one enemy wounded by ${esc(nm(v))} but not slain: on a natural 6 it suffers another Wound.</p><div class="btnrow col">${whoBtns(hit)}</div>`, win)).v] || t;
    }
    const r = d6(); groups.push({ label: `Venom: ${nm(t)} (natural 6)`, side: win, dice: [r], ok: r === 6, res: r === 6 ? 'another Wound' : 'shrugs it off' });
    if (r === 6) { notes.push(`Venom: ${nm(t)} suffers another Wound.`); await wound(t, 'rider', v, groups); }
  }
  for (const id of f[lose]) {
    const m = G.models[id]; if (!m.alive || !m.fx.callousRisk) continue;
    const r = d6(); groups.push({ label: `Callous Leadership: ${nm(m)}`, side: m.side, dice: [r], ok: r !== 1, res: r === 1 ? 'a Wound' : 'spared' });
    if (r === 1) { notes.push(`Callous Leadership: ${nm(m)} lost the Duel and is punished.`); await wound(m, 'rider', null, groups); }
  }
  for (const id of f[lose]) {
    const d = G.models[id]; if (!d.alive || !flag(d, 'cornered') || !trapped.has(d.id)) continue;
    const near = G.models.filter(o => o.alive && o !== d && (touching(o, d) || edge(o, d) <= 1));
    if (!near.length) continue;
    notes.push(`Cornered Beast: ${nm(d)} lashes out – a Strength 4 hit on ${near.length} model${near.length > 1 ? 's' : ''}.`); log(`Cornered Beast: ${nm(d)} lashes out at everything around it.`, d.side);
    for (const o of near) {
      const cav = isCav(o);
      await woundRoll({ src: d, str: 4, tgt: o, groups, noMight: 1, label: `Cornered Beast S4 → ${nm(o)}` });
      if (cav && o.alive && isCav(o)) await woundRoll({ src: d, str: 4, tgt: o, part: 'mount', groups, noMight: 1, label: `Cornered Beast S4 → ${MOUNTS[o.mount.key].naam}` });
    }
  }
  for (const id of f.good.concat(f.evil)) {
    const m = G.models[id]; if (!m.st.murder) continue;
    const n = Math.min(m.st.murder, m.wMax - m.w); m.st.murder = 0;
    if (m.alive && n > 0) { m.w += n; notes.push(`Murderous Power: ${nm(m)} regains ${n} Wound${n > 1 ? 's' : ''}.`); log(`Murderous Power: ${nm(m)} feeds and regains ${n} Wound${n > 1 ? 's' : ''}.`, m.side); }
  }
}
/* The Dragon's Hoard: with 1 gold a model may re-roll one To Wound roll in each fight */
function hoardOnce(D, w) { if (hoardGold(w) < 1) return null; D.hoard = D.hoard || {}; return D.hoard[w.id] = D.hoard[w.id] || { why: 'The Dragon’s Hoard' }; }
/* Animosity (Uglúk's Scouts) and "Looks like meat's back on the menu, boys!": +1 To Wound in Strikes */
function animosity(w, f) {
  if (!f || armyOf(w) !== 'US') return 0;
  const eng = f[w.side].map(i => G.models[i]).filter(o => o.alive && o !== w);
  return (kwHas(w, 'Orc') && eng.some(o => kwHas(o, 'Uruk-hai'))) || (kwHas(w, 'Uruk-hai') && eng.some(o => kwHas(o, 'Orc'))) ? 1 : 0;
}
/* The Hordes of Mordor (The Black Gate): Mordor Orcs Engaged in a Combat gain +1 To Wound against an outnumbered opponent
   (only the models in base contact count, supporters do not) */
function hordesOfMordor(w, f, win) {
  if (armyOf(w) !== 'BG' || !kwHas(w, 'Mordor Orc') || !f[win].includes(w.id)) return false;
  const n = s => f[s].filter(i => G.models[i].alive).length;
  return n(other(win)) < n(win);
}
const scoutsMod = (w, f) => animosity(w, f) + (w.fx.meat ? 1 : 0);
/* The Last Alliance: Aiglos, Hadhafang, the Shards of Narsil and the Elven lance (+1 To Wound in Strikes) */
function allianceMod(w, t) {
  const ud = U(w).melee; let k = 0;
  if (ud.aiglos) k++;
  if ((ud.hadhafang || w.gear.hadhafang) && kwHas(t, 'Spirit')) k++;   // Hadhafang (Elrond, or Arwen's option)
  if (ud.heroElves && isMonster(t)) k++; // Hero of the Elves (Glorfindel)
  if (w.shardsHeld) k++;
  if (w.gear.lance && isCav(w) && w.st.charged && !w.st.chargeTerrain) k++; // no lance bonus when it charged within Difficult Terrain
  return k;
}
/* Re-roll natural 1s To Wound: Noldorin Daggers, and Strength of Númenor (supporting or supported by a Rivendell model) */
function allianceRe(w, f) {
  if (U(w).melee.noldorin) return true;
  if (!f || !kwHas(w, 'Númenor') || G.sides[w.side].key !== 'LA') return false;
  const sup = f.sup[w.side].includes(w.id), riv = id => { const o = G.models[id]; return o.alive && o !== w && kwHas(o, 'Rivendell') && touching(o, w); };
  return sup ? f[w.side].some(riv) : f.sup[w.side].some(riv);
}
/* Defensive Stance (Rivendell): Elf Warriors that did not move in the Move Phase re-roll natural 1s To Wound in Strikes */
function stanceRe(w) {
  if (G.sides[w.side].key !== 'RIV' || isHero(w) || !kwHas(w, 'Elf')) return false;
  return !('mvdMove' in w.st ? w.st.mvdMove : w.st.moved);
}
/* Lord of the West: once per fight one failed To Wound roll may be re-rolled */
function lordWest(D, w) { if (!flag(w, 'lordWest')) return null; D.lotw = D.lotw || {}; return D.lotw[w.id] = D.lotw[w.id] || { why: 'Lord of the West' }; }
/* Unarmed (-1 To Wound) and Battle Wisdom (+1 To Wound for Lothlórien Warriors near Celeborn) */
function lorienMod(w) {
  let k = U(w).melee.unarmed ? -1 : 0;
  if (!isHero(w) && kwHas(w, 'Lothlórien') && alive(w.side).some(o => flag(o, 'battleWisdom') && edge(o, w) <= 3)) k++;
  return k;
}
async function udunFlames(f, groups, notes) {
  if (!['good', 'evil'].some(s => f[s].some(i => flag(G.models[i], 'udun')))) return;
  for (const s of ['good', 'evil']) for (const id of f[s].concat(f.sup[s])) {
    const t = G.models[id]; if (!t.alive || !t.st.udun) continue; t.st.udun = 0;
    const r = d6(); groups.push({ label: `Flame of Udûn: ${nm(t)}`, side: t.side, dice: [r], ok: r !== 6, res: r === 6 ? 'set Ablaze' : 'unburnt' });
    if (r === 6) { t.ablaze = 1; notes.push(`${nm(t)} is Set Ablaze by the Flame of Udûn.`); log(`${nm(t)} is Set Ablaze by the Flame of Udûn.`, other(t.side)); }
  }
}
async function finalBlows(f, groups, notes) {
  await udunFlames(f, groups, notes);
  for (const side of ['good', 'evil']) for (const id of f[side].concat(f.sup[side])) {
    const h = G.models[id]; if (h.alive || !flag(h, 'finalBlow') || h.st.finalBlow) continue;
    h.st.finalBlow = 1;
    const foes = f[other(side)].concat(f.sup[other(side)]).map(i => G.models[i]).filter(o => o.alive);
    if (!foes.length) continue;
    notes.push(`One Final Blow: ${nm(h)} strikes every enemy in the fight as he falls.`); log(`One Final Blow: ${nm(h)} strikes every enemy in the fight as he falls.`, side);
    for (const t of foes) if (t.alive) await woundRoll({ src: h, str: 4, tgt: t, part: isCav(t) ? easier(4, t) : 'rider', mod: 0, strike: 1, groups, label: `${nm(h)} (One Final Blow) → ${nm(t)}` });
  }
}
async function finishDuel(win, why, notes, groups) {
  if (G.duel) for (const i of G.duel.f.good.concat(G.duel.f.evil)) G.models[i].st.reckless = 0;   // Reckless Fighter lasts until the Combat is resolved
  const D = G.duel, lose = other(win), hit = D ? D.f[lose].concat(D.f.sup[lose]).map(i => G.models[i]) : [], names = shortNames(hit);
  const fate = m => !m.alive ? '<b class="n">slain</b>' : m.lost && m.wMax > 1 ? `${m.w} Wound${m.w === 1 ? '' : 's'} left` : 'unhurt';
  const html = `<p class="verdict"><b class="${win}">${SIDE[win].naam} wins</b> <small>${esc(why)}</small></p>
    ${hit.length ? `<ul class="outcome">${hit.map(m => `<li><span class="who" data-mid="${m.id}">${esc(names[m.id])}</span> ${fate(m)}</li>`).join('')}</ul>` : ''}
    ${notes.length ? `<ul class="dnotes">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    ${groups.length ? `<details class="dice"><summary>Show the dice</summary><div class="fresh">${compact(groups).map(rollHTML).join('')}</div></details>` : ''}`;
  if (['good', 'evil'].some(s => !isAI(s)) && !FAST) renderDuel(html);
  else { await sleep(350); closeDuel(); }
}

/* ---------- Brutal Power Attacks (Rules Manual p.91-92) ---------- */
const BPA_TXT = {
  rend: m => `<b>Rend</b> – ${S(m).a} To Wound rolls against one enemy, using its Strength instead of its Defence.`,
  barge: () => `<b>Barge</b> – every enemy in the fight, supporters too, is pushed back 3″; whoever cannot go the full 3″ is knocked Prone. Then a free move of D3+3″, and it may charge again. The fight ends.`,
  maw: () => `<b>Gaping Maw</b> – instead of Strikes, one enemy on a 25mm base suffers a Wound on a 2+; if it is not prevented the enemy is swallowed whole and the Drake regains a Wound.`,
  momentum: () => `<b>Unstoppable Momentum</b> – instead of Strikes, a Strength 9 hit on every enemy he is Engaged with.`,
  web: () => `<b>Caught in a Web</b> – instead of Strikes, one enemy of the fight suffers a Strength 8 hit and, if it survives, is Paralysed.`,
  crush: m => `<b>Crushing Strength</b> – one enemy in the fight suffers a Strength 10 hit, and another each time the To Wound roll succeeds, until one fails or it is slain.`,
  hurl: m => `<b>Hurl</b> – throw one weaker enemy D3″ + the Strength difference at another enemy (Intelligence ${S(m).i}+ to choose the target). Two S6 hits on the thrown model, one on the one it lands on. The fight ends.`
};
function whoBtns(list, extra) { return list.map(m => `<button class="who" data-mid="${m.id}" data-v="${m.id}">${esc(nm(m))}${extra ? ' · ' + esc(extra(m)) : ''}</button>`).join(''); }
/* short names for crowded panels, with a letter when several models share one */
function shortNames(list) {
  const base = m => nm(m).split(',')[0], count = {}, seen = {};
  for (const m of list) count[base(m)] = (count[base(m)] || 0) + 1;
  const out = {};
  for (const m of list) { const b = base(m); seen[b] = (seen[b] || 0) + 1; out[m.id] = count[b] > 1 ? `${b} ${String.fromCharCode(64 + seen[b])}` : b; }
  return out;
}
/* the living models a winner may make Strikes against. The Courage of Elfhelm (Fords of Isen): not Théodred within 6" of Elfhelm, if there is another */
function strikable(list) {
  const on = list.filter(x => x.alive), rest = on.filter(t => !(t.uid === 'theodred' && armyOf(t) === 'FI' && alive(t.side).some(o => o.uid === 'elfhelm' && edge(o, t) <= 6)));
  return rest.length ? rest : on;
}
async function askStrikes(list, trapped, autoPick, side) {
  const names = shortNames([...new Set(list.flatMap(r => r.tg.concat([r.m])))]);
  const rows = list.map(({ m, tg, sup }) => { const def = autoPick(tg);
    return `<div class="hrow"><p class="hn"><span class="who" data-mid="${m.id}">${esc(names[m.id])}</span>${sup ? ' <small>supporting</small>' : ''} strikes</p>
      <div class="pills" role="radiogroup" aria-label="Target for ${esc(names[m.id])}">${tg.map(t => `<label class="who" data-mid="${t.id}"><input type="radio" name="s${m.id}" value="${t.id}"${t === def ? ' checked' : ''}><span>${esc(names[t.id])}${trapped.has(t.id) ? ' · ×2' : ''}${t.wMax > 1 ? ` · ${t.w}W` : ''}</span></label>`).join('')}</div></div>`; }).join('');
  const r = await ask(`<h3>Choose your targets</h3><p class="sub">Point at a name to find the model on the table. ×2: Trapped, each Strike makes two To Wound rolls against that model.</p>${rows}<div class="btnrow"><button class="seal" data-v="ok">Strike</button></div>`, side);
  const out = {};
  for (const { m } of list) if (r.vals && r.vals['s' + m.id] != null && r.vals['s' + m.id] !== '') out[m.id] = +r.vals['s' + m.id];
  return out;
}
async function askBpa(w, rendable, opts, hurlable, mawable = [], crushable = rendable, webable = []) {
  const r = await ask(`<h3>${esc(nm(w))} wins</h3><p>Strike as normal, or use a Brutal Power Attack (one per turn)?</p>${opts.map(k => `<p class="muted">${BPA_TXT[k](w)}</p>`).join('')}
    ${f_hcNote(w, opts)}<div class="btnrow"><button class="seal" data-v="s">Strikes</button>${opts.map(k => `<button data-v="${k}">${{ maw: 'Gaping Maw', momentum: 'Unstoppable Momentum', crush: 'Crushing Strength', web: 'Caught in a Web' }[k] || k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>`, w.side);
  if (r.v === 's') return null;
  if (r.v === 'barge' || r.v === 'momentum') return { k: r.v };
  const pool = (r.v === 'rend' ? rendable : r.v === 'crush' ? crushable : r.v === 'maw' ? mawable : r.v === 'web' ? webable : hurlable).filter(m => m.alive);
  if (pool.length === 1) return { k: r.v, t: pool[0] };
  const q = await ask(`<h3>${{ rend: 'Rend', crush: 'Crushing Strength', maw: 'Gaping Maw', hurl: 'Hurl', web: 'Caught in a Web' }[r.v]}: which enemy?</h3><p class="muted">${r.v === 'rend' ? 'The To Wound rolls use its Strength.' : r.v === 'crush' ? 'Strength 10 hits until a To Wound roll fails.' : r.v === 'maw' ? 'Only models on a 25mm base can be swallowed.' : 'Only models with a lower Strength than ' + esc(nm(w)) + ' can be thrown.'}</p><div class="btnrow col">${whoBtns(pool, m => 'S' + S(m).s + ' · ' + m.w + 'W')}</div>`, w.side);
  return { k: r.v, t: G.models[+q.v] };
}
function f_hcNote(w, opts) { return opts.includes('barge') ? '' : `<p class="muted">${esc(nm(w))} fought a Heroic Combat this turn, so it cannot Barge or Hurl.</p>`; }
async function doRend(w, t, groups) {
  if (!t || !t.alive) return;
  let attacks = S(w).a; if (flag(w, 'monstrousCharge') && w.st.charged) attacks++;
  // Rend (Rules Manual p.91): against a Cavalry model the attacker's player must choose the rider or the Mount. The NPC
  // takes the part with the lower Strength (the easier To Wound); a test that answers 'auto' does the same.
  const npcPart = !isCav(t) ? 'rider' : U(t).stats[3] <= MOUNTS[t.mount.key].s ? 'rider' : 'mount';
  const part = !isCav(t) ? 'rider' : (isAI(w.side) || window.WT_TEST_AIMCAV === 'auto') ? npcPart : await ask(`<h3>Rend: which part?</h3><p class="sub">${esc(nm(w).split(',')[0])} rends ${esc(nm(t).split(',')[0])}: the rider or the ${esc(MOUNTS[t.mount.key].naam)}.</p><div class="btnrow col"><button class="seal" data-v="rider">The rider · Strength ${U(t).stats[3]}</button><button data-v="mount">The ${esc(MOUNTS[t.mount.key].naam)} · Strength ${MOUNTS[t.mount.key].s}</button></div>`, w.side).then(r => r.v);
  log(`${nm(w)} Rends ${nm(t)}.`, w.side);
  for (let i = 0; i < attacks && t.alive && (part === 'rider' || isCav(t)); i++) await woundRoll({ src: w, str: S(w).s, tgt: t, part, useStr: 1, groups, label: `${nm(w)} Rend → ${part === 'mount' ? MOUNTS[t.mount.key].naam : nm(t)}` });
}
/* Crushing Strength (Beorn and Grimbeorn in Bear form): S10 hits until a To Wound roll fails or the model is slain */
async function doCrush(w, t, groups) {
  if (!t || !t.alive) return;
  log(`${nm(w)} uses Crushing Strength on ${nm(t)}.`, w.side);
  let n = 0;
  for (; n < 50 && t.alive; n++) if (!await woundRoll({ src: w, str: 10, tgt: t, part: 'rider', groups, label: `${nm(w)} Crushing Strength S10 → ${nm(t)}` })) break;
}
function pushOut(m, fromX, fromZ, dist) {
  let dx = m.x - fromX, dz = m.z - fromZ, L = Math.hypot(dx, dz); if (L < .01) { dx = 0; dz = 1; L = 1; }
  const base = Math.atan2(dx / L, dz / L); let best = { d: 0, x: m.x, z: m.z };
  for (const da of [0, .3, -.3, .6, -.6, .9, -.9, 1.25, -1.25, 1.57, -1.57, 1.9, -1.9]) {
    const sx = Math.sin(base + da), sz = Math.cos(base + da); let ok = 0;
    for (let s = .1; s <= dist + 1e-6; s += .1) { if (blockedAt(m.x + sx * s, m.z + sz * s, m, 1)) break; ok = s; }
    if (ok > best.d + 1e-6) best = { d: ok, x: m.x + sx * ok, z: m.z + sz * ok };
    if (ok >= dist - .05) break;
  }
  if (best.d < dist - .05) {   // friends in the way may Make Way, up to 3" for a Barge (one of them, or two with Phalanx)
    for (const da of [0, .3, -.3, .6, -.6, .9, -.9, 1.25, -1.25, 1.57, -1.57, 1.9, -1.9]) {
      const x = m.x + Math.sin(base + da) * dist, z = m.z + Math.cos(base + da) * dist;
      if (!clearOfFoes(m, x, z) || !backLineOk(m, m.x, m.z, x, z)) continue;
      const way = inTheWay(m, m.x, m.z, x, z, m.r, null); if (!way.length || !way.every(o => o.side === m.side && canMakeWay(o))) continue;
      if (way.length > 1 && !(way.length === 2 && flag(m, 'phalanx') && !isCav(m) && way.every(o => flag(o, 'phalanx')))) continue;
      const mw = []; for (const o of way) { const sp = makeWaySpot(o, m, x, z, mw, 3); if (!sp) break; mw.push(sp); }
      if (mw.length === way.length) return { d: dist, x, z, mw };
    }
  }
  return best;
}
async function doBarge(w, movers, notes) {
  log(`${nm(w)} Barges into the enemy!`, w.side);
  movers = movers.slice().sort((a, b) => Math.hypot(b.x - w.x, b.z - w.z) - Math.hypot(a.x - w.x, a.z - w.z));
  for (const l of movers) {
    if (!l.alive || flag(l, 'immovable')) continue;   // an Immovable Object (War Beast, Smaug) cannot be Barged (Rules Manual p.98)
    const p = pushOut(l, w.x, w.z, 3), x0 = l.x, z0 = l.z;
    for (const q of p.mw || []) { const o = G.models[q.id], ox = o.x, oz = o.z; o.x = q.x; o.z = q.z; animPath(o, [[ox, oz], [o.x, o.z]]); notes.push(`${nm(o)} Makes Way for ${nm(l)}.`); }
    l.x = p.x; l.z = p.z; animPath(l, [[x0, z0], [l.x, l.z]]);
    if (p.d < 2.95) { if (!l.prone) knockDown(l); notes.push(`${nm(l)} cannot go back the full 3″ (only ${fmt(p.d)}) and is knocked Prone.`); }
  }
  G.ver++;
}
async function doHurl(w, h, lose, notes, groups) {
  let r = d3();
  if (flag(w, 'gauntlets') && r === 1) { groups.push({ label: 'Metal Gauntlets: re-roll the Hurl distance', side: w.side, dice: [r] }); r = d3(); }
  const dist = r + S(w).s - S(h).s;
  groups.push({ label: `Hurl distance: D3 + ${S(w).s - S(h).s} (Strength difference)`, side: w.side, dice: [r], ok: true, res: fmt(dist) });
  const sup = flag(w, 'intellect'), t2 = sup ? [] : [d6(), d6()], need = S(w).i, pass = sup || t2[0] + t2[1] >= need;
  groups.push({ label: `Intelligence ${nm(w)} ${sup ? '(Superior Intellect)' : need + '+'}`, side: w.side, dice: t2, ok: pass, res: pass ? 'passed: it picks the target' : 'failed: the enemy picks the target' });
  G.hurlT = G.hurlT || [];
  const cands = alive(lose).filter(e => e !== h && !e.traitor && !G.hurlT.includes(e.id) && edge(w, e) <= dist + 1e-6 && canSee(w, e)).sort((a, b) => edge(w, a) - edge(w, b));
  const chooser = pass ? w.side : lose;
  let t = null;
  if (cands.length) {
    if (isAI(chooser)) t = window.AI && AI.hurlTarget ? AI.hurlTarget(w, h, cands, pass) : cands[0];
    else if (cands.length === 1) t = cands[0];
    else {
      tray('Hurl', groups);
      const q = await ask(`<h3>${esc(nm(w))} hurls ${esc(nm(h))}</h3><p>${pass ? `${esc(nm(w))} passed its Intelligence test: choose whom it throws ${esc(nm(h))} at.` : `${esc(nm(w))} failed its Intelligence test: you choose which of your models it lands on.`} (within ${fmt(dist)}, in sight)</p><div class="btnrow col">${whoBtns(cands, e => fmt(edge(w, e)) + (S(e).s <= 5 ? '' : ' · stays standing'))}</div>`, chooser);
      t = G.models[+q.v];
    }
  }
  const x0 = h.x, z0 = h.z;
  const hit2 = async (m, n, label) => {
    for (let i = 0; i < n && m.alive; i++) await woundRoll({ src: w, str: 6, tgt: m, noMight: 1, groups, label: `${label} → ${nm(m)}` });
    if (m.alive && m.mount && isCav(m)) for (let i = 0; i < n && isCav(m); i++) await woundRoll({ src: w, str: 6, tgt: m, part: 'mount', noMight: 1, groups, label: `${label} → ${MOUNTS[m.mount.key].naam}` });
  };
  const flying = async m => { if (!m.alive || !m.mount) return; groups.push({ label: `${nm(m)} is Knocked Flying`, side: m.side, dice: [], ok: false }); m.mount = null; sizeModel(m); refigure(m); m.prone = 1; m.st.knocked = 1; setProne(m); await woundRoll({ str: 3, tgt: m, groups, label: 'Fall S3' }); };
  log(`${nm(w)} hurls ${nm(h)}${t ? ' at ' + nm(t) : ''}!`, w.side);
  if (t) {
    G.hurlT.push(t.id);
    const wasCav = isCav(h);
    await hit2(h, 2, 'Hurled S6');
    if (h.alive && wasCav) await flying(h);
    if (h.alive) {
      const a0 = Math.atan2(w.x - t.x, w.z - t.z); let spot = null;
      for (const R of [0, .15, .4]) { for (const da of [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.45, -2.45, Math.PI]) {
        const rr = t.r + h.r + .02 + R, x = t.x + Math.sin(a0 + da) * rr, z = t.z + Math.cos(a0 + da) * rr;
        if (!blockedAt(x, z, h, 0)) { spot = { x, z }; break; } } if (spot) break; }
      if (!spot) spot = { x: t.x + Math.sin(a0) * (t.r + h.r + .02), z: t.z + Math.cos(a0) * (t.r + h.r + .02) };
      h.x = spot.x; h.z = spot.z; animPath(h, [[x0, z0], [h.x, h.z]]);
      if (!h.prone) { h.prone = 1; setProne(h); }
      notes.push(`${nm(h)} lands next to ${nm(t)} and is Prone.`);
    } else notes.push(`${nm(h)} does not survive the throw.`);
    const tCav = isCav(t);
    if (S(t).s <= 5 && !tCav && !t.prone) { t.prone = 1; setProne(t); notes.push(`${nm(t)} is knocked Prone.`); }
    await hit2(t, 1, 'Struck S6');
    if (t.alive && tCav) await flying(t);
  } else {
    let dx = h.x - w.x, dz = h.z - w.z, L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    let best = null;
    for (let s = .2; s <= dist + 1e-6; s += .2) { const x = h.x + dx * s, z = h.z + dz * s; if (Math.hypot(x - w.x, z - w.z) - w.r - h.r > dist) break; if (!blockedAt(x, z, h, 1)) best = { x, z }; }
    if (best) { h.x = best.x; h.z = best.z; animPath(h, [[x0, z0], [h.x, h.z]]); }
    notes.push(`No enemy within ${fmt(dist)} to aim at: ${nm(h)} is thrown across the field.`);
    const wasCav = isCav(h);
    if (!wasCav && !h.prone) { h.prone = 1; setProne(h); }
    await hit2(h, 2, 'Hurled S6');
    if (h.alive && wasCav) await flying(h);
  }
  G.ver++;
}
function startHcMove(ids, mv, what) { G.hcMove = { ids: ids.slice(), all: ids.slice(), mv: mv || 0, what: what || 'Heroic Combat' }; if (!isAI(G.models[ids[0]].side)) { setSelFor(G.models[ids[0]].side, ids[0]); log(mv ? `${nm(G.models[ids[0]])} may move ${mv}″ or charge again – or press Done.` : 'Choose where the Heroic Combat winners go, or press Done.'); } refresh(); }
const hcMv = m => (G.hcMove && G.hcMove.mv) || S(m).mv;
async function hcMoveTo(m, x, z, e) {
  let p = e ? chargeSpot(m, e) : findPath(m, x, z, 'move');
  if (!p || p.err) return flash('Cannot go there' + (p && p.err ? ': ' + p.err : '.'));
  if (p.cost > moveBudget(m) + 1e-6) return flash(`Too far: ${fmt(p.cost)} of ${fmt(moveBudget(m))}.`);
  if (e && !canSee(m, e)) return flash('No line of sight to that enemy.');
  const run = await obstacleTests(m, p.pts, !!e);
  if (run.stop) {
    const last = run.pts[run.pts.length - 1]; m.x = last[0]; m.z = last[1]; G.ver++; animPath(m, run.pts); log(`${nm(m)} moves ${run.why}.`, m.side);
    if (p.tread && p.tread.length) await relentlessHits(m, run.pts, []);
    await afterObstacle(m, run); m.st.hcWalked = (m.st.hcWalked || 0) + pathCost(m, run.pts);
    const foe = landedFoe(m, run); if (foe) { log(`${nm(m)} lands in the Control Zone of ${nm(foe)} and must charge.`, m.side); return hcMoveTo(m, 0, 0, foe); }
    m.st.hcWalked = 0; return hcMoveDone(m);
  }
  m.st.hcWalked = 0; m.x = e ? p.x : x; m.z = e ? p.z : z; if (e) linkCharge(m, e, p); G.ver++;
  if (e && G.hcMove.what === 'Barge') m.st.charged = 1;
  animPath(m, p.pts); goldPickup(m, p.pts); log(`${nm(m)} ${e ? 'charges ' + nm(e) : 'moves'} after the ${G.hcMove.what === 'Barge' ? 'Barge' : 'Heroic Combat'}.`, m.side);
  if (p.tread && p.tread.length) await relentlessHits(m, p.pts, []);
  hcMoveDone(m);
}
/* A free Heroic Combat to reach a friend (TTA): "Let him go or I'll have you, Longshanks!" (Sam, for Frodo) and "For Théoden!" (Déorwine). If the friend is
   Engaged and within 6", and the Hero is in another Combat, he may declare it in his own Combat. If he wins and kills every enemy in it, his Heroic Combat
   Move joins the friend's Combat, or if that is not possible, brings him as close to the friend as possible. */
const JOIN_COMBAT = [
  { uid: 'sam', flag: 'letgo', ward: 'frodo', rule: "Let him go or I'll have you, Longshanks!" },
  { uid: 'deorwine', flag: 'forTheoden', ward: 'theoden', rule: 'For Théoden!' }];
async function letHimGoDeclare(dec) {
  for (const J of JOIN_COMBAT) {
    const sam = alive('good').find(m => m.uid === J.uid && flag(m, J.flag)), fro = alive('good').find(m => m.uid === J.ward);
    if (!sam || !fro || sam.fx.transfix || sam.paralysed || dec[sam.id] || !engaged(fro) || edge(fro, sam) > 6) continue;
    const f = G.fights.find(x => !x.done && (x.good.includes(sam.id) || x.evil.includes(sam.id)));
    if (!f || f.good.includes(fro.id) || f.evil.includes(fro.id) || f.hc && f.hc.length && f.hc.includes(sam.id)) continue;
    const use = isAI('good') ? true : (await ask(`<h3>${esc(J.rule)}</h3><p>${esc(nm(sam))} may declare a free Heroic Combat in his own Combat. If he wins it and kills every enemy in it, he makes his Move to join the Combat of ${esc(nm(fro))}, or moves as close to him as he can.</p><div class="btnrow"><button class="seal" data-v="y">Declare it</button><button data-v="n">No</button></div>`, 'good')).v === 'y';
    if (!use) continue;
    f.hc = (f.hc || []).concat(sam.id); f.letGo = fro.id;
    log(`${nm(sam)} declares a free Heroic Combat: "${J.rule}"`, 'good');
  }
}
/* The place Sam moves to: the first enemy in Frodo's Combat he can charge, else the spot within his Move that is closest to Frodo */
function letGoTarget(sam, fro) {
  const F = G.fights.find(x => !x.done && (x.good.includes(fro.id) || x.evil.includes(fro.id))), budget = moveBudget(sam) + 1e-6;
  if (F) for (const e of fightMembers(F)[other(sam.side)].slice().sort((a, b) => cdist(a, sam) - cdist(b, sam))) {
    const p = chargeSpot(sam, e);
    if (p && !p.err && p.cost <= budget && canSee(sam, e)) return { e };
  }
  const r = S(sam).mv, here = cdist(sam, fro);
  let best = null, bd = here;
  for (let dx = -r; dx <= r; dx += 1) for (let dz = -r; dz <= r; dz += 1) {
    const x = sam.x + dx, z = sam.z + dz;
    if (Math.hypot(dx, dz) > r) continue;
    const d = Math.hypot(x - fro.x, z - fro.z);
    if (d >= bd) continue;
    const p = findPath(sam, x, z, 'move');
    if (!p || p.err || p.cost > budget) continue;
    best = { x, z }; bd = d;
  }
  return best;
}
async function letHimGo(sam, froId) {
  const fro = G.models[froId], tgt = letGoTarget(sam, fro);
  if (!tgt) { log(`${nm(sam)} cannot get closer to ${nm(fro)}.`, sam.side); return; }
  G.hcMove = { ids: [sam.id], all: [sam.id], mv: 0, what: 'Let him go' };
  await hcMoveTo(sam, tgt.x, tgt.z, tgt.e ? G.models[tgt.e.id] : null);
  if (G.hcMove) endHcMove();
}
function hcMoveDone(m) {
  G.hcMove.ids = G.hcMove.ids.filter(i => i !== m.id);
  if (!G.hcMove.ids.length) endHcMove(); else setSelFor(m.side, G.hcMove.ids[0]);
  afterAction();
}
function endHcMove() {
  const again = G.hcMove && G.hcMove.what === 'Barge' ? G.hcMove.all : [];
  G.hcMove = null;
  const doneIds = new Set(G.fights.filter(f => f.done).flatMap(f => f.good.concat(f.evil)).filter(i => !again.includes(i))), prevDone = G.fights.filter(f => f.done);
  pairCombats();
  for (const f of G.fights) if (f.good.concat(f.evil).every(i => doneIds.has(i))) f.done = 1;
  G.fights = prevDone.concat(G.fights.filter(f => !f.done)).map((f, i) => Object.assign(f, { k: i }));
  refresh();
}
async function nextFight() {
  if (G.hcMove) return endHcMove();
  if (G.fights.some(f => !f.done)) return flash('Resolve all fights first.');
  await attackProps();
  await endPhase();
}
async function endPhase() {
  G.phase = 'end'; for (const m of G.models) if (m.mad) sane(m); refresh();
  await burnSupplies();
  await burnAblaze();
  await breakDrums();
  disableEngines();
  await mirrorFate();
  willOfEvilEnd();
  greatEyeRing();
  for (const s of ['good', 'evil']) { const left = alive(s); if (left.length === 1 && left[0].ringOn) kill(left[0], 'succumbs to the Ring and is lost (My Precious!)'); }
  const low = ['good', 'evil'].filter(s => standing(s) <= G.sides[s].start * .25 || !standing(s));
  for (const m of alive().filter(m => m.fx.enrage)) { const groups = []; log(`The rage leaves ${nm(m)}.`, m.side); await wound(m, 'rider', null, groups); tray('Enrage Beast', groups); }
  for (const m of alive()) Object.assign(m.fx, { transfix: 0, hstrike: 0, hstrikeDue: 0, hstrength: 0, hdefence: 0, hresolve: 0, forFrodo: 0, haccuracy: 0, hmarch: 0, hchannel: 0, bladewrath: 0, enrage: 0, enchant: 0, hymn: 0, lay: 0, callous: 0, callousRisk: 0, meat: 0 });
  await paralyseRecover();
  if (low.length || (G.maxTurns && G.turn >= G.maxTurns)) return finishGame();
  await newTurn();
}
/* Line of Command (Húrin, Minas Tirith): while Húrin is alive and on the battlefield, the opponent gains no Victory Points for
   wounding or slaying a General with the Gondor keyword */
function lineOfCommand(side) {
  const gen = G.models[G.sides[side].general];
  return !!gen && kwHas(gen, 'Gondor') && alive(side).some(m => m.uid === 'hurin');
}
function scoreVP() {
  const vp = { good: 0, evil: 0 }, rows = { good: [], evil: [] };
  const broken = s => G.sides[s].broken || brokenNow(s);
  const bn = x => alive(x).filter(m => m.gear.banner).length + liveProps().filter(o => o.kind === 'drum' && o.owner === x && drumPlaying(o)).length;
  if (G.scen === 'domination' || G.scen === 'destroy_supplies') {
    for (const s of ['good', 'evil']) {
      const e = other(s), gen = G.models[G.sides[e].general];
      const add = (n, t) => { if (n) { vp[s] += n; rows[s].push([t, n]); } };
      if (G.scen === 'domination') G.obj.forEach((o, i) => { const f = objCount(o, s, 3), x = objCount(o, e, 3), n = objPoints(f, x); add(n, `objective ${i ? i + 1 : '1 (centre)'}: ${f} against ${x}`); });
      else {
        const mine = G.obj.filter(o => o.side === e), burnt = mine.filter(o => o.gone).length, theirs = G.obj.filter(o => o.side === s && o.gone).length;
        add(burnt * 3, `${burnt} enemy Supply Marker${burnt === 1 ? '' : 's'} destroyed`);
        const held = mine.filter(o => !o.gone && objCount(o, s, 3) > objCount(o, e, 3)).length; add(held, 'more models near intact enemy supplies');
        if (burnt > theirs) add(1, 'destroyed more supplies than the enemy');
      }
      const big = G.scen === 'domination' ? 2 : 3;
      if (gen && !lineOfCommand(e)) { if (!gen.alive && !gen.reserve) add(big, 'enemy General slain'); else if (gen.lost) add(1, 'enemy General wounded'); }
      if (broken(e)) add(broken(s) ? 1 : 3, broken(s) ? 'enemy Broken' : 'enemy Broken, we are not');
      if (G.scen === 'destroy_supplies') { if (!bn(e)) add(2, 'enemy has no banner left'); if (bn(s) > bn(e)) add(2, 'more banners than the enemy'); else if (bn(s)) add(1, 'own banner still flying'); }
    }
    goldVP(vp, rows);
    return { vp, rows };
  }
  for (const s of ['good', 'evil']) {
    const e = other(s), gen = G.models[G.sides[e].general];
    const add = (n, t) => { if (n) { vp[s] += n; rows[s].push([t, n]); } };
    if (gen && !lineOfCommand(e)) { if (!gen.alive && !gen.reserve) add(5, 'enemy General slain'); else if (gen.lost && gen.w === 1) add(3, 'enemy General badly wounded'); else if (gen.lost) add(1, 'enemy General wounded'); }
    if (broken(e)) add(broken(s) ? 3 : 5, broken(s) ? 'enemy Broken' : 'enemy Broken, we are not');
    if (!bn(e)) add(2, 'enemy has no banner left');
    if (bn(s) > bn(e)) add(2, 'more banners than the enemy'); else if (bn(s)) add(1, 'own banner still flying');
    if (standing(e) <= G.sides[e].start * .25) add(3, 'enemy reduced to 25%');
    add(Math.min(3, G.models.filter(m => m.side === e && isHero(m) && !m.alive && !m.reserve).length), 'enemy Heroes slain');
  }
  goldVP(vp, rows);
  return { vp, rows };
}
/* ---------- the Book of Battles ---------- */
function recordBattle() {
  if (!window.WTREC || !G || !G.over || G.training || !G.gid) return;
  const bothAI = isAI('good') && isAI('evil');
  if (bothAI) return;
  const mode = NET ? 'online' : (isAI('good') || isAI('evil')) ? 'npc' : 'hotseat';
  const you = NET ? (NET.side || null) : mode === 'npc' ? (isAI('good') ? 'evil' : 'good') : null;
  const side = s => {
    const ms = G.models.filter(m => m.side === s), sd = G.sides[s], gen = G.models[sd.general];
    const top = ms.filter(m => m.kills > 0).sort((a, b) => b.kills - a.kills)[0];
    return { key: sd.key, army: sd.naam, start: sd.start, lost: Math.min(sd.start, casualties(s)), heroesLost: ms.filter(m => isHero(m) && !m.alive && !m.reserve).length,
      general: gen ? nm(gen).split(',')[0] : '', generalSlain: !!(gen && !gen.alive), broken: !!sd.broken, top: top ? { name: nm(top), kills: top.kills } : null };
  };
  const res = !G.over.win ? 'draw' : you ? (G.over.win === you ? 'won' : 'lost') : null;
  const mins = G.started ? Math.max(1, Math.round((Date.now() - G.started) / 60000)) : null;
  if (window.WTUSE && !isGuest() && mins) WTUSE.end(mins);
  WTREC.add({ id: G.gid, at: Date.now(), mode, you, res, win: G.over.win || null, scen: G.scen, pts: G.roster && G.roster.limit || 0, turns: G.turn, mins,
    level: mode === 'npc' && window.AI && AI.brain ? AI.brain.level || '' : '', vp: G.over.vp, good: side('good'), evil: side('evil') });
}
function finishGame() {
  const { vp, rows } = scoreVP();
  let win = vp.good === vp.evil ? null : vp.good > vp.evil ? 'good' : 'evil';
  if (!standing('good')) win = 'evil'; if (!standing('evil')) win = 'good';
  G.over = { win, vp, rows, notes: ['good', 'evil'].map(unbrokenWhy).filter(Boolean) }; G.phase = 'over';
  recordBattle(); if (!G.training) dropSave();
  log(win ? `${SIDE[win].naam} wins the battle, ${vp[win]} to ${vp[other(win)]} Victory Points.` : `A draw: ${vp.good} to ${vp.evil}.`, win || '');
  if (window.AI && (isAI('good') || isAI('evil'))) AI.endGame(G.over, G.ctrl, G.turn);
  refresh();
  if (G.onOver) { const f = G.onOver; G.onOver = null; f(G.over); }
  else showOver();
}
function showOver() {
  const o = G.over, hs = humanSide();
  const title = !o.win ? 'A draw' : NET ? (o.win === NET.side ? 'Victory!' : 'Your opponent wins') : hs && isAI(other(hs)) ? (o.win === hs ? 'Victory!' : 'The NPC wins') : SIDE[o.win].naam + ' wins the battle';
  ask(`<h3>${esc(title)}</h3><p>${esc(scenOf().name)} ended after turn ${G.turn}.${hs && isAI(other(hs)) ? ' The NPC has learned from this battle.' : ''}</p>
    <div class="cols">${['good', 'evil'].map(s => `<div class="col ${s}"><h4>${SIDE[s].naam}: ${o.vp[s]} points</h4><p>${o.rows[s].map(([t, n]) => `${esc(t)}: ${n}`).join('<br>') || 'no points'}</p></div>`).join('<div class="vs">·</div>')}</div>
    ${(o.notes || []).map(t => `<p class="overnote">${esc(t)}</p>`).join('')}
    ${window.WTREC && WTREC.all().some(b => b.id === G.gid) ? `<p class="sub">Written in the Book of Battles: ${WTREC.all().length} battle${WTREC.all().length > 1 ? 's' : ''} so far.</p>` : ''}
    <div class="btnrow"><button class="seal" data-v="menu">To the menu</button><button data-v="book">The Book of Battles</button><button data-v="stay">Look at the board</button></div>`, 'local').then(r => { if (r.v === 'menu') toMenu(); if (r.v === 'book') { toMenu(); window.showScreen && showScreen('scrRecord'); } });
}

/* ================= Flow: one step forward, for player and NPC ================= */
async function advance() {
  if (!G) return;
  if (G.compel && G.compel.done) return escape();   // leave the model where it stands
  if (G.phase === 'deploy') { const bad = deployProblems(); if (bad) return flash(bad); undo = []; placeMirror(); await goldSetup(); await ballistaeAssault(); G.phase = 'priority'; return newTurn(); }
  if (G.phase === 'move') { G.compel = null; G.pick = null; G.lightning = null; return nextMove(); }
  if (G.phase === 'shoot') return nextShoot();
  if (G.phase === 'fight') return nextFight();
}
let aiBusy = false, aiTimer = 0;
function aiPump() {
  clearTimeout(aiTimer);
  aiTimer = setTimeout(aiStep, FAST ? 0 : 250);
}
async function aiStep() {
  if (!G || aiBusy || busy || !window.AI || G.phase === 'over' || !$('modal').hidden && !FAST) { if (G && !aiBusy && G.phase !== 'over' && (isAI('good') || isAI('evil'))) aiTimer = setTimeout(aiStep, 400); return; }
  const want = whoActs(); if (!want || !isAI(want)) return;
  if (saveDue) saveBattle();   // the NPC is about to act: a good moment to keep the battle
  aiBusy = true; refresh();
  try {
    if (G.phase === 'deploy' && G.dep) {
      const D = G.dep;
      if (D.stage === 'objectives' && isAI(D.who)) { const sp = aiObjSpot(D.who); if (sp) depPlaceObj(D.who, sp[0], sp[1]); }
      else if (D.stage === 'warbands' && D.cur && isAI(D.cur.side)) depDone(D.cur.side);
    }
    else if (G.phase === 'deploy') await advance();
    else if (G.phase === 'move') { await AI.movePhase(G.active); await advance(); }
    else if (G.phase === 'shoot') { await AI.shootPhase(G.active); await advance(); }
    else if (G.phase === 'fight') {
      if (G.hcMove) { await AI.hcMove(G.hcMove.ids.slice()); if (G.hcMove) endHcMove(); }
      else {
        const next = G.fights.filter(f => !f.done).sort((a, b) => (b.hc ? 1 : 0) - (a.hc ? 1 : 0))[0];
        if (next) await openCombat(next); else await advance();
      }
    }
  } catch (err) { console.error(err); }
  aiBusy = false; refresh();
}
function whoActs() {
  if (!G) return null;
  if (G.compel && G.compel.done) return G.models[G.compel.caster].side;   // the enemy player moves this model, whoever is active
  if (G.phase === 'deploy') return G.dep && G.dep.stage !== 'done' ? (G.dep.cur ? G.dep.cur.side : G.dep.who) : isAI('good') && isAI('evil') ? 'good' : null;
  if (G.phase === 'move' || G.phase === 'shoot') return G.active;
  if (G.phase === 'fight') { if (G.hcMove) return G.models[G.hcMove.ids[0]].side; return G.fights.some(f => !f.done) ? G.priority : G.priority; }
  return null;
}
const aiTurn = () => G && isAI(whoActs()) && G.phase !== 'over';
/* input is closed on this screen: the NPC or the online opponent is acting */
const blocked = () => !!G && G.phase !== 'over' && (aiTurn() || (!!NET && !G.backPick && (G.phase === 'priority' || G.phase === 'end' || (!!whoActs() && !mine(whoActs())) || (G.phase === 'deploy' && G.depReady && G.depReady[actor || NET.side]))));

/* ================= Display ================= */
function renderHint() {
  const h = $('hint'); if (h.classList.contains('bad') || !G) return;
  const side = SIDE[G.active] && SIDE[G.active].naam; let t = '';
  if (G.backPick) t = `${G.backPick.name || 'The model'} loses: tap on the gold band where it backs away (1″ in a straight line).`;
  else if (tool === 'measure') t = 'Measuring tape: click a start point and an end point. Esc stops.';
  else if (tool === 'eye') t = 'Model’s eye view: drag to look around. Esc or the button returns.';
  else if (focusF) { const F = fightMembers(focusF); t = `Fight: ${F.good.map(nm).join(', ')} against ${F.evil.map(nm).join(', ')}${F.sg.length + F.se.length ? ' (with spear support)' : ''}. Hover a name in the panel to find the model.`; }
  else if (G.phase === 'over') t = 'The battle is over.';
  else if (aiTurn()) t = `The NPC (${SIDE[whoActs()].naam}) is thinking…`;
  else if (NET && G.phase === 'deploy' && G.depReady && G.depReady[NET.side]) t = 'Your deployment is done. Waiting for your opponent…';
  else if (blocked()) t = whoActs() ? `Your opponent (${SIDE[whoActs()].naam}) is playing…` : 'One moment…';
  else if (G.phase === 'deploy' && G.dep) t = depHint();
  else if (G.phase === 'deploy') t = `Deployment: move your models within ${zoneDepth()}″ of your edge and within 6″ of their Captain. Click a model, then a spot; the Group button places several at once.`;
  else if (G.lightning) t = 'Conjure Lightning: click a point at least 12″ from your own models.';
  else if (G.compel) t = `${['Compel', 'Eldamar Madrigal', 'Temptation of Sauron', 'Sauron’s Will'][G.compel.full || 0]}: click where ${nm(G.models[G.compel.target])} must go.`;
  else if (G.pick) t = `${G.pick.key.startsWith('song_') ? SONGS[G.pick.key.slice(5)][0] : POWERS[G.pick.key].naam}: click the target within ${G.pick.rng}″.`;
  else if (G.hcMove) t = G.hcMove.what === 'Barge' ? `Barge: ${nm(G.models[G.hcMove.ids[0]])} may move ${G.hcMove.mv}″ – click a spot, or an enemy to charge.` : 'Heroic Combat: click where the Hero goes, or an enemy to charge.';
  else if (G.phase === 'move') t = G.mv && G.mv.sub === 'heroic' ? `${nm(G.models[G.mv.hero])} acts first (Heroic Move), then his With Me group.` : (group.size > 1 ? (matchMedia('(pointer: coarse)').matches ? `Group of ${groupList().length}: tap the board to move them together. The Group button clears it.` : `Group of ${groupList().length}: click the board to move them together (Esc clears).`) : `${G.active === G.priority ? side + ' has Priority and activates first.' : side + ' activates.'} Pick a model, click the board to move or an enemy to charge. ${matchMedia('(pointer: coarse)').matches ? 'Select formation on the card moves a group.' : 'Shift+drag selects a group.'} The Group button selects several models.`);
  else if (G.phase === 'shoot' && G.sh && G.sh.sub === 'heroic') t = `Heroic Shoot: ${nm(G.models[G.sh.hero])} shoots first${alive(G.active).some(m => m.st.loosed === G.sh.hero) ? ', with every friend he called (Loose!)' : ''}. Pick a shooter and a target, then press Heroic Shoot done.`;
  else if (G.phase === 'shoot') t = alive(G.active).some(m => !canShoot(m)) ? `${side} shoots. Pick a shooter and point at an enemy to see the line of sight.` : `${side} has nobody who can shoot.`;
  else if (G.phase === 'fight') { const n = G.fights.filter(f => !f.done).length, hc = G.fights.filter(f => !f.done && f.hc && f.hc.length).length; t = !n ? 'All fights are resolved.' : hc ? `Heroic Combat: resolve the red fight${hc > 1 ? 's' : ''} marked ! first (${hc} of ${n} left). The other fights wait.` : `${SIDE[G.priority].naam} chooses the order: click a fight (${n} left).`; }
  h.textContent = t;
}
let lastTopB = 0;
addEventListener('resize', () => { lastTopB = 0; if (G) renderTop(); });
function renderTop() {
  const order = ['deploy', 'priority', 'move', 'shoot', 'fight', 'end'], i = order.indexOf(G.phase === 'over' ? 'end' : G.phase);
  document.querySelectorAll('#phases li').forEach(li => { const j = order.indexOf(li.dataset.p); li.className = j === i ? 'now' : j < i ? 'done' : ''; if (li.dataset.p === 'priority') li.innerHTML = G.priority && ['move', 'shoot', 'fight', 'end'].includes(G.phase) ? `Priority <span class="pw ${G.priority}" title="${SIDE[G.priority].naam} has Priority">⚑ ${SIDE[G.priority].naam}</span>` : 'Priority'; });
  const br = ['good', 'evil'].filter(s => G.sides[s].broken).map(s => SIDE[s].naam);
  $('turn').innerHTML = G.phase === 'deploy' ? 'Before the battle' : G.phase === 'over' ? 'Battle over' : `Turn ${G.turn} · <span class="chip ${G.active}">${SIDE[G.active].naam}${isAI(G.active) ? ' · NPC' : NET ? (G.active === NET.side ? ' · you' : ' · opponent') : ''}</span>${br.length ? ' · Broken: ' + br.join(', ') : ''}`;
  { const os = objStatus(); if (os || G.phase !== 'deploy') $('turn').innerHTML += ` · <a id="objBar" title="Show the Victory Points right now">${os || 'Score'}</a>`; }
  const n = $('next'); let lab = 'Done', dis = busy || blocked();
  if (G.phase === 'over') { lab = 'To the menu'; dis = false; }
  else if (aiTurn()) lab = 'NPC is playing…';
  else if (NET && G.phase === 'deploy' && G.depReady && G.depReady[NET.side]) lab = 'Waiting for opponent…';
  else if (blocked()) lab = 'Opponent is playing…';
  else if (G.phase === 'deploy' && G.dep) lab = G.dep.stage === 'warbands' && G.dep.cur ? 'Warband placed' : G.dep.stage === 'objectives' ? 'Place an objective' : 'Deployment';
  else if (G.phase === 'deploy') lab = 'Deployment done';
  else if (G.compel && G.compel.done) lab = 'Leave it there';
  else if (G.hcMove) lab = G.hcMove.what === 'Barge' ? 'Done with the Barge' : 'Done with Heroic Combat';
  else if (G.phase === 'move') lab = G.mv && G.mv.sub === 'heroic' ? 'Heroic Move done' : `${SIDE[G.active].naam}: end activations`;
  else if (G.phase === 'shoot') lab = G.sh && G.sh.sub === 'heroic' ? 'Heroic Shoot done' : `${SIDE[G.active].naam}: end shooting`;
  else if (G.phase === 'fight') { const o = G.fights.filter(f => !f.done).length; lab = o ? `${o} fight${o > 1 ? 's' : ''} left` : 'End turn'; dis = dis || o > 0; }
  else if (G.phase === 'priority' || G.phase === 'end') { lab = 'One moment'; dis = true; }
  n.textContent = lab; n.disabled = dis;
  $('tUndo').disabled = !canUndo() || blocked();
  { const tb = Math.round($('top').getBoundingClientRect().bottom); if (tb > 0 && tb !== lastTopB) { lastTopB = tb; $('hint').style.top = (tb + 6) + 'px'; $('logView').style.top = (tb + 6) + 'px'; } }
  $('tMeasure').classList.toggle('on', tool === 'measure'); $('tEye').classList.toggle('on', tool === 'eye');
  { const ok = G.phase === 'deploy' || (G.phase === 'move' && mine(G.active) && !blocked()); if (!ok && groupMode) { groupMode = false; clearGroup(); } $('tGroup').classList.toggle('on', groupMode); $('tGroup').disabled = !ok; $('tGroup').lastElementChild.textContent = groupMode && groupList().length ? `Group ${groupList().length}` : 'Group'; }
}
const undoSide = () => ((G.phase === 'move' && undo.length && undo[undo.length - 1].clean) || (G.phase === 'deploy' && undo.length)) ? G.models[undo[undo.length - 1].id].side : null;
const canUndo = () => isGuest() ? NETX.undo === NET.side : !!undoSide() && (!NET || undoSide() === (actor || NET.side));
function statusText(m) {
  if (!m.alive) return 'Slain';
  const bits = [];
  if (m.prone) bits.push('Prone – choose Stand up when it activates');
  if (engaged(m)) bits.push(m.st.charged ? 'charged into combat' : 'in combat');
  if (supportingNow(m)) { const f = alive(m.side).find(o => o !== m && engaged(o) && touching(o, m)); bits.push(`supports ${nm(f)} with its spear`); }
  else if (G.phase === 'move' && supportReach(m).length && m.side === G.active) bits.push('can reach a friend in combat to support');
  const Wb = m.gear.missile && MISSILES[m.gear.missile];
  if (Wb && Wb.bow && G.phase === 'move' && m.side === G.active) bits.push(m.st.moved > S(m).mv / 2 + 1e-6 ? 'moved too far to shoot' : `may move up to ${fmt(S(m).mv / 2)} and still shoot`);
  if (m.paralysed) bits.push('Paralysed: does nothing until it recovers (a 6 in the End Phase)');
  else if (m.fx.transfix) bits.push('Transfixed');
  if (m.gob && isCav(m)) bits.push(`${m.gob.bows} Goblin${m.gob.bows === 1 ? '' : 's'} with a bow${m.gob.sh ? ' and the shield Goblin' : ''} on the Warg`);
  if (m.ablaze) bits.push('Set Ablaze – a Strength 5 hit each End Phase until it lies down');
  if (isDrummer(m)) { const o = G.props.find(p => p.id === m.drumOf); if (o && !o.gone) bits.push(drumPlaying(o) ? 'the Drum is playing' : 'the Drum is silent'); }
  if (cried(m) && G.phase === 'move') bits.push('Piercing Cry: no charge this turn');
  if (m.arrived === G.turn && G.phase === 'move') bits.push('just risen: no charge this turn');
  if (m.st.knocked) bits.push('cannot act this turn');
  if (m.st.stunned) bits.push('stunned by the Frying Pan: cannot Move this turn');
  if (m.shardsHeld) bits.push('wields the shards of Narsil: +1 To Wound');
  if (m.mad) bits.push(`Broken Mind: ${SIDE[m.mad].naam} controls him this turn; nobody can use his Might, Will or Fate`);
  if (m.traitor) bits.push('A Traitor Within: the enemy takes him for a friend, until he charges, burns supplies or Saruman is wounded');
  if (m.ringOn) bits.push('wears the One Ring: Invisible');
  if (m.locks != null) bits.push(`Galadriel’s locks: ${m.locks} re-roll${m.locks === 1 ? '' : 's'} left`);
  { const g = (G.props || []).find(o => o.kind === 'gold' && o.carrier === m.id && !o.gone); if (g) bits.push('carries a piece of Smaug’s gold'); }
  if (flag(m, 'smaug') && G.goldDone) bits.push(`has reclaimed ${G.sides[m.side].goldBack || 0} of 3 Gold Markers`);
  if (hoardGold(m)) bits.push(`hoards ${m.gold} gold`);
  if (m.fx.callous) bits.push('Callous Leadership: +1 to Duel rolls this fight');
  if (G.fx && G.fx.durburz === m.side && mGoblin(m)) bits.push('Durbûrz’s Will: +2 Move');
  if (G.chal) for (const c of G.chal) if (chalLive(c) && (c.by === m.id || c.tgt === m.id)) { const o = G.models[c.by === m.id ? c.tgt : c.by]; bits.push(c.by === m.id ? `has challenged ${nm(o)}${c.acc ? '' : ' (declined)'}` : `${c.acc ? 'accepted' : 'declined'} the challenge of ${nm(o)}`); }
  if (flag(m, 'foresight') && G.sides[m.side].foresight) bits.push(`${G.sides[m.side].foresight} Foresight point${G.sides[m.side].foresight > 1 ? 's' : ''} left`);
  if (G.phase === 'move') bits.push(m.st.moved ? `moved ${fmt(m.st.moved)}` : m.st.act === 2 ? 'done' : m.side === G.active ? 'can activate' : 'waiting');
  if (G.phase === 'shoot' && m.gear.missile) { const r = canShoot(m); bits.push(r && r !== 'not their turn' ? r : r ? '' : 'can shoot'); }
  const fx = [];
  if (m.fx.hstrike) fx.push(`Heroic Strike +${m.fx.hstrike}`); if (m.fx.hstrength) fx.push('Heroic Strength'); if (m.fx.hdefence) fx.push('Heroic Defence');
  if (m.fx.hresolve) fx.push('Heroic Resolve'); if (m.fx.hchannel) fx.push('Channelling'); if (m.fx.hmarch) fx.push('Heroic March'); if (m.fx.haccuracy) fx.push('Heroic Accuracy');
  if (gundabadHorn(m.side) && kwHas(m, 'Gundabad')) fx.push('Horn of Gorgoroth: +2 Courage'); if (gundabadHorn(other(m.side))) fx.push('Horn of Gorgoroth: -2 Courage');
  if (kwHas(m, 'Gundabad')) for (const k of Object.keys(TOWER)) if (raisedBanner(m.side, k)) fx.push(TOWER[k][0]);
  if (m.fx.forFrodo) fx.push('For Frodo!'); if (m.fx.shieldwall && G.phase === 'fight') fx.push('Shieldwall +1 D');
  for (const p of G.powers) if (p.caster === m.id || p.target === m.id) fx.push(POWERS[p.key].naam);
  return bits.filter(Boolean).join(' · ') + (fx.length ? ` — ${fx.join(', ')}` : '');
}
const EMBLEM = {
  Gondor: '<path d="M12 3v18M12 6l-4 3M12 6l4 3M12 10l-5 3M12 10l5 3M12 14l-4 3M12 14l4 3" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  Rohan: '<path d="M5 18c2-6 5-9 9-10l3-3 1 4-2 2c1 3 0 6-2 7" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  Fellowship: '<circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.6" fill="none"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
  Isengard: '<path d="M8 20V10M11 20V6M14 20V7M17 20V10M8 13c-2-1-3 0-3 2" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  Dunland: '<path d="M4 18l8-13 8 13zM9 18l3-5 3 5" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  Eagle: '<path d="M3 10c4 0 6 2 9 5 3-3 5-5 9-5-3 3-5 6-9 9-4-3-6-6-9-9z" stroke="currentColor" stroke-width="1.6" fill="none"/>'
};
function emblemFor(m) { const k = U(m).kw; const key = ['Gondor', 'Rohan', 'Fellowship', 'Isengard', 'Dunland', 'Eagle'].find(x => k.includes(x)) || (k.includes('Bird') ? 'Dunland' : m.side === 'good' ? 'Gondor' : 'Isengard'); return `<svg class="emb" viewBox="0 0 24 24" aria-hidden="true">${EMBLEM[key]}</svg>`; }
function renderCard() {
  const m = selM(), c = $('card'); if (!m || !G) { c.hidden = true; return; } c.hidden = false;
  const u = U(m), s = S(m), tier = m.tier ? TIERS[m.tier].naam : u.hero ? 'Hero' : 'Warrior';
  const W = m.gear.missile ? MISSILES[m.gear.missile] : null;
  const gearBits = [u.gear, m.gear.shield ? 'shield' : '', m.gear.lightShield ? 'light shield' : '', m.gear.spear ? 'spear' : '', m.gear.twoH ? 'two-handed weapon' : '', m.gear.banner ? 'banner' : '', m.gear.horn ? 'war horn' : '', m.gear.brand ? 'Flaming Brand' : '', m.gear.cloak ? 'Elven cloak' : '', m.gear.armour ? (m.gear.armour === 2 ? 'heavy armour' : 'extra armour') : '', m.gear.woodSpear ? 'Wood Elf spear' : '', m.gear.pike ? 'pike' : '', m.gear.lorienGuard ? 'Lórien Guard' : '', m.gear.mirror ? 'Mirror of Galadriel' : '', W ? `${W.naam} (${W.r}″, S${W.s})` : '', isCav(m) ? MOUNTS[m.mount.key].naam : ''].filter(Boolean).join(', ');
  const acts = [];
  if (canTake(m) && mine(m.mad) && !blocked()) acts.push(`<button data-act="madden" class="seal" title="Broken Mind: you control him this turn. He may Move or Charge, also his own men.">Activate him</button>`);
  if (G.phase === 'move' && m.side === G.active && m.alive && mine(m.side) && !blocked()) {
    if (castable(m) === 'ok') acts.push(`<button data-act="cast">Cast a power</button>`);
    if (canSing(m)) acts.push(`<button data-act="sing">Sing a song</button>`);
    if (m.prone && !canActivate(m)) acts.push(`<button data-act="stand" class="seal">Stand up</button>`);
    if (m.ablaze && !m.st.moved && (!canActivate(m) || G.cur === m.id)) acts.push(`<button data-act="smother" class="seal" title="Lie down (Prone) and give up this move to put out the flames.">Put out the flames</button>`);
    if (isDrummer(m) && !m.st.moved && !canActivate(m) && liveProps().some(o => o.id === m.drumOf && !o.carried && touchProp(m, o))) acts.push(`<button data-act="carry" aria-pressed="${!!m.st.carry}" title="Carry the Drum at half Move; it is set down behind him.">${m.st.carry ? 'Carrying the Drum' : 'Carry the Drum'}</button>`);
    if (canWill(m)) acts.push(`<button data-act="will" title="Once per game, instead of moving: every Moria Goblin gains +2 Move this turn, and those within 6″ of him pass Courage Tests to charge a Terror model.">Durbûrz’s Will</button>`);
    if (gifted(m, 'frodo') && !m.st.light && (!canActivate(m) || G.cur === m.id)) acts.push(`<button data-act="light" title="Start his Activation: on a 3+ he counts as having cast Blinding Light. This also happens when he Moves.">Light of Eärendil</button>`);
    if (canRing(m) && !m.ringOn) acts.push(`<button data-act="ringOn" title="He becomes Invisible. At the start of each later Activation, Sauron’s Will: on a 1-2 the enemy moves him.">Put on the Ring</button>`);
    if (canRing(m) && m.ringOn && !m.st.ringStuck) acts.push(`<button data-act="ringOff" title="Needs a Courage Test.">Take off the Ring</button>`);
    if (canChangeForm(m)) acts.push(`<button data-act="form" class="seal" title="Skin-changer: the ${formName(U(m).form)} is placed in base contact; Wounds, Might, Will and Fate stay the same. He then carries on with his Activation.">Change into a ${formName(U(m).form)}</button>`);
    if (fireOK(m)) acts.push(`<button data-act="fire" class="seal" title="Once per game: while Uglúk lives, friendly models within 3″ of this objective count as two (Dominant (2)).">Get a fire going</button>`);
    if (m.pass && canDismount(m)) acts.push(`<button data-act="passoff" title="The Passenger is placed in base contact. ${m.pass.uid === 'gimli' ? 'He may Activate once Legolas has finished.' : 'He can Move no further this phase.'} ${esc(nm(m).split(',')[0])} may go on.">${esc(UNITS[m.pass.uid].name.split(' ')[0])} gets down</button>`);
    if (G.phase === 'move' && G.cur === m.id) for (const o of horseOffers(m)) acts.push(`<button data-act="gethorse:${o.id}" title="Back on your horses: they change places and he rides on. This ends his Move.">Take the horse of the ${esc(nm(o))}</button>`);
    if (canDismount(m)) acts.push(`<button data-act="dismount" aria-pressed="${G.dismount === m.id}" title="The rider is placed next to his mount and carries on on foot, with his own Move less what he rode. The mount leaves the battle for good.">${G.dismount === m.id ? 'Click where he steps down' : 'Dismount'}</button>`);
    if (G.cur === m.id) acts.push(`<button data-act="done">Done with this model</button>`);
    if (groupable(m)) {
      const n = groupList().length;
      if (n > 1 && group.has(m.id)) acts.push(`<button data-act="ungroup">Group of ${n} · clear</button>`);
      else acts.push(`<button data-act="formation" title="Selects every free model linked to this one by gaps of 1″ or less. Shift+click or Shift+drag also selects.">Select formation</button>`);
    }
  }
  if (canSwapMissile(m) && !blocked()) { const W2 = MISSILES[m.gear.missile2]; acts.push(`<button data-act="swapMissile" title="${esc(W2.naam)}: ${W2.r}″, S${W2.s}">Use the ${esc(W2.naam.toLowerCase())} instead</button>`); }
  if (G.phase === 'shoot' && m.side === G.active && m.alive && mine(m.side) && !blocked() && shieldShootable(m))
    acts.push(`<button data-act="shieldThrow" aria-pressed="${m.gear.missile === 'shieldthrow'}" title="Once per game: 6″, S4, re-roll the To Hit roll; a model on a 25mm base that is hit is knocked Prone.">${m.gear.missile === 'shieldthrow' ? 'Throwing the shield · use the bow' : 'Throw the shield instead'}</button>`);
  c.classList.toggle('mini', !UI.profile);
  const head = `<div class="cardhead" style="color:${SIDE[m.side].kleur}">${emblemFor(m)}<div class="ct"><h3>${esc(u.name)}</h3><p class="sub">${esc(G.sides[m.side].naam)} · ${tier}${m.general ? ' · General' : ''}${isAI(m.side) ? ' · NPC' : NET ? (m.side === NET.side ? ' · yours' : ' · opponent') : ''}</p></div>
    <div class="cbtn"><button data-ui="profile" aria-expanded="${UI.profile}">${UI.profile ? 'Hide profile' : 'Show profile'}</button><button class="x" data-ui="close" aria-label="Close and deselect">×</button></div></div>`;
  if (!UI.profile) {
    c.innerHTML = `${head}<p class="status">${isHero(m) ? `M${m.M}${m.freeM ? '+' + m.freeM : ''} W${m.W}${m.freeW ? '+' + m.freeW : ''} F${m.F} · ` : ''}W ${m.w}/${m.wMax} · ${esc(statusText(m))}</p>${acts.length ? `<div class="acts">${acts.join('')}</div>` : ''}`;
    return;
  }
  c.innerHTML = `${head}
    <table class="prof"><tr>${['Mv', 'Fv', 'Sv', 'S', 'D', 'A', 'W', 'C', 'I'].map(k => `<th>${k}</th>`).join('')}</tr>
    <tr><td>${s.mv}″</td><td>${s.f}</td><td>${s.sh}+</td><td>${s.s}</td><td>${s.d}${m.fx.shieldwall && G.phase === 'fight' ? '+1' : ''}</td><td>${s.a}</td><td>${m.w}/${m.wMax}</td><td>${s.c}+</td><td>${s.i}+</td></tr></table>
    ${isCav(m) ? `<p class="sub">Mount: ${esc(MOUNTS[m.mount.key].naam)} · D${MOUNTS[m.mount.key].d}</p>` : ''}
    ${isHero(m) ? `<div class="mwf">${[['Might', m.M, m.freeM], ['Will', m.W, m.freeW], ['Fate', m.F, 0]].map(([k, v, f]) => `<span>${k} <i>${'◆'.repeat(Math.max(0, v))}${f ? '<b title="free this turn">+' + f + ' free</b>' : ''}</i></span>`).join('')}</div>${m.freeM ? '<p class="sub">Mighty Hero: one free Might point every turn, on top of his own store.</p>' : ''}` : ''}
    <p class="status">${esc(statusText(m))}</p>${acts.length ? `<div class="acts">${acts.join('')}</div>` : ''}
    <p class="sub">${esc(gearBits)}</p>
    <ul class="rules">${u.rules.map(r => { const t = RULE_TEXT[r]; return `<li class="${t && !t[1] ? 'no' : ''}"><em>${esc(r)}</em> ${t ? '– ' + esc(t[0]) : ''}</li>`; }).join('')}</ul>`;
}
$('card').addEventListener('click', async e => {
  const ub = e.target.closest('[data-ui]');
  if (ub) { if (ub.dataset.ui === 'profile') { UI.profile = !UI.profile; saveUI(); applyView(); } else { clearGroup(); select(null); } return; }
  const b = e.target.closest('[data-act]'); if (!b || busy || blocked()) return; const m = selM(); if (!m) return;
  if (isGuest()) return NET.send({ t: 'card', act: b.dataset.act, mid: m.id });
  await cardAct(b.dataset.act, m);
});
async function cardAct(act, m) {
  if (act === 'madden') { if (m && canTake(m) && mine(m.mad)) lend(m); return; }
  if (act === 'swapMissile' && m && canSwapMissile(m)) { const k = m.gear.missile; m.gear.missile = m.gear.missile2; m.gear.missile2 = k; return refresh(); }
  if (act === 'shieldThrow' && m && m.alive && mine(m.side) && G.phase === 'shoot' && m.side === G.active) { aimShield(m, m.gear.missile !== 'shieldthrow'); return refresh(); }
  if (!m || !m.alive || !mine(m.side) || G.phase !== 'move' || m.side !== G.active) return;
  if (act === 'fire') await getFire(m);
  if (act === 'cast') await castMenu(m);
  if (act === 'sing') await songMenu(m);
  if (act === 'stand') await standUp(m);
  if (act === 'smother') await smother(m);
  if (act === 'light') { await beginActivation(m); refresh(); }
  if (act === 'ringOn') await ringPut(m);
  if (act === 'will') await durburzWill(m);
  if (act === 'ringOff') await ringOff(m);
  if (act === 'carry') { m.st.carry = m.st.carry ? 0 : 1; G.ver++; refresh(); }
  if (act === 'done') { if (berserkTarget(m)) return flash(`${nm(m)} ${bzWhy(m)}: he can charge an enemy, so he must.`); finishActivation(m); afterAction(); }
  if (act === 'passoff' && m.pass && canDismount(m)) { const n = passengerOff(m); setDown(n, m); undo.length = 0; log(`${nm(n)} gets down from the ${MOUNTS[m.mount.key].naam}.`, m.side); refresh(); return; }
  if (act.startsWith('gethorse:')) { const o = horseOffers(m).find(o => o.id === +act.slice(9)); if (o) { takeHorse(m, o); finishActivation(m); } refresh(); return; }
  if (act === 'dismount' && canDismount(m)) { G.dismount = G.dismount === m.id ? null : m.id; G.ver++; refresh(); if (G.dismount != null) flash(`Click on which side of the ${MOUNTS[m.mount.key].naam} ${nm(m)} steps down. Press the button again to stay mounted.`); }
  if (act === 'form') await changeForm(m);
  if (act === 'formation') selectFormation(m);
  if (act === 'ungroup') { clearGroup(); refresh(); }
}
const SWORDS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l11 11M20 4L9 15M13 17l4 4M7 21l4-4M17 13l4 4M3 17l4-4"/></svg>';
let markHover = null;
function drawFightsOverview(list) {
  clearG(fightG);
  for (const f of list) { const F = fightMembers(f), hc = !!(f.hc && f.hc.length); for (const a of F.good) for (const b of F.evil) if (touching(a, b)) { const y = Math.max(heightAt(a.x, a.z), heightAt(b.x, b.z)) + .9; fightG.add(line3([new V(a.x, y, a.z), new V(b.x, y, b.z)], hc ? 0xff6a4d : 0xffe2a0, hc ? .95 : .7)); }
    if (hc) for (const id of f.hc) { const m = G.models[id]; if (m && m.alive) fightG.add(loop3(m.x, m.z, m.r + .15, 0xff6a4d, .95)); } }
}
$('markers').addEventListener('mouseover', e => { const b = e.target.closest('.mk'); if (!b || focusF) return; const f = G.fights[+b.dataset.f]; if (f && f !== markHover) { markHover = f; drawFight(f, false); } });
$('markers').addEventListener('mouseout', e => { if (focusF || (e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.mk'))) return; markHover = null; renderMarkers(); });
function renderMarkers() {
  const open = G.phase === 'fight' && !G.hcMove && mine(G.priority) && !blocked() && !busy && !G.duel && !focusF ? G.fights.filter(f => !f.done) : [];
  // Heroic Combat fights are resolved before all others: they come first, in red, and the rest wait (dimmed) until they are done
  const isHc = f => !!(f.hc && f.hc.length), hcFirst = open.some(isHc);
  open.sort((a, b) => isHc(b) - isHc(a));
  $('markers').innerHTML = open.map((f, i) => { const F = fightMembers(f), hc = isHc(f), who = hc ? f.hc.map(id => nm(G.models[id]).split(',')[0]).join(', ') : '';
    return `<button class="mk ${hc ? 'hc' : hcFirst ? 'wait' : ''}" data-f="${f.k}" aria-label="${hc ? `Heroic Combat by ${esc(who)}: resolve this fight first` : hcFirst ? `Fight ${i + 1}: waits for the Heroic Combat` : `Resolve fight ${i + 1}`}" title="${esc(F.good.map(nm).join(', '))} against ${esc(F.evil.map(nm).join(', '))}${hc ? ` · Heroic Combat by ${esc(who)}: resolve first` : hcFirst ? ' · waits until the Heroic Combat fights are done' : ''}">${SWORDS}<b>${hc ? '!' : i + 1}</b> ${F.good.length} v ${F.evil.length}${hc ? ' · Heroic Combat: first' : ''}</button>`; }).join('');
  if (!focusF) { if (open.length && !markHover) drawFightsOverview(open); else if (!open.length) clearG(fightG); }
}
function refresh() { if (!G) return; if (G.backPick) syncBackPick(); if (window.FigModel) G.models.forEach(m => { const o = objs[m.id]; if (o && FigModel.stale(m, o)) refigure(m); }); updateObjVis(); renderTop(); renderHint(); renderCard(); renderMarkers(); renderBadges(); updateRings(); updateSelVis(); if (aiTurn()) aiPump(); if (isHost()) netSnapSoon(); saveSoon(); }
/* floating labels above the models: state (charged, support, no shooting) and key gear */
const GEARSVG = {
  bow: '<path d="M6 3c7 3 7 15 0 18M6 3v18" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 12h13M15 9l4 3-4 3" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  thrown: '<path d="M3 21L19 5M14 4h6v6" fill="none" stroke="currentColor" stroke-width="2.2"/>',
  banner: '<path d="M6 2v20" stroke="currentColor" stroke-width="2.2"/><path d="M7 4h12l-3 4 3 4H7z" fill="currentColor"/>',
  spear: '<path d="M5 21L17 7" stroke="currentColor" stroke-width="2.2"/><path d="M15 3l6 0-1 6-5 2z" fill="currentColor"/>',
  horn: '<path d="M3 8c6 0 11 3 16 9l2-3c-4-6-10-10-18-10z" fill="currentColor"/>',
  twoH: '<path d="M12 2v15M8 17h8M12 17v5" stroke="currentColor" stroke-width="2.4" fill="none"/><path d="M12 2l2 3v10h-4V5z" fill="currentColor"/>',
  shield: '<path d="M4 3h16v9c0 4-4 7-8 9-4-2-8-5-8-9z" fill="currentColor"/>',
  ring: '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="3"/>',
  horse: '<path d="M4 17c2-6 5-8 9-8l4-4 2 2-2 4 2 6h-3l-1-4h-3l-2 4z" fill="currentColor"/>'
};
const GEARNAME = { bow: 'bow', thrown: 'throwing weapons', banner: 'banner', spear: 'spear', horn: 'war horn', shield: 'shield', twoH: 'two-handed weapon', ring: 'The One Ring', horse: 'Asfaloth (horse)' };
const narrow = () => innerWidth < 760;
const UI = { profile: !narrow(), gear: true, heroes: true, dice: !narrow(), log: !narrow(), logFold: false, hint: true };
try { Object.assign(UI, JSON.parse(localStorage.getItem('wartable-view') || '{}')); } catch (e) { }
const saveUI = () => { try { localStorage.setItem('wartable-view', JSON.stringify(UI)); } catch (e) { } };
let showGear = UI.gear;
function applyView() {
  showGear = UI.gear;
  $('dice').hidden = !UI.dice; $('log').hidden = !UI.log;
  $('log').classList.toggle('folded', !!UI.logFold); $('logFold').setAttribute('aria-expanded', String(!UI.logFold));
  $('hint').classList.toggle('off', !UI.hint);
  document.querySelectorAll('[data-view]').forEach(i => { i.checked = !!UI[i.dataset.view]; });
  if (UI.dice) $('viewDot').hidden = true;
  renderBadges(); renderCard();
}
function gearKeys(m) {
  const k = [], W = m.gear.missile && MISSILES[m.gear.missile];
  if (m.gear.banner) k.push('banner');
  if (W && W.bow) k.push('bow'); else if (W && W.thrown) k.push('thrown');
  if (m.gear.spear) k.push('spear');
  if (m.gear.horn) k.push('horn');
  // a Rohan model with the Shield option shows a shield badge, as Haldir's bow does (only when taken)
  if (m.gear.shield && (U(m).kw || []).includes('Rohan')) k.push('shield');
  if (m.gear.twoH) k.push('twoH');
  // the options without a model of their own: The One Ring, and the horse of Asfaloth
  if (m.gear.ring) k.push('ring');
  if (m.mount && m.mount.alive && m.mount.key === 'asfaloth') k.push('horse');
  return k;
}
function badgesOf(m) {
  const b = [];
  if (!m.alive || G.phase === 'deploy' || G.phase === 'over') return b;
  if (focusF) { const F = fightMembers(focusF); if (F.good.includes(m) || F.evil.includes(m)) b.push(['fname ' + m.side, nm(m)]); else if (F.sg.includes(m) || F.se.includes(m)) b.push(['fname sup', nm(m) + ' · support']); }
  const fightish = ['move', 'shoot', 'fight'].includes(G.phase);
  if (m.prone) b.push(['prone', 'Prone']);
  if (fightish && m.st.charged && engaged(m)) b.push(['chg', 'Charged']);
  if (fightish && supportingNow(m)) b.push(['sup', 'Support']);
  else if (G.phase === 'move' && m.side === G.active && mine(m.side) && !m.st.act && supportReach(m).length) b.push(['reach', 'Can support']);
  const W = m.gear.missile && MISSILES[m.gear.missile];
  if (W && (G.phase === 'move' || G.phase === 'shoot') && m.side === G.active) {
    if (W.bow && m.st.moved > S(m).mv / 2 + 1e-6) b.push(['noshot', 'No shooting']);
    else if (m.st.jumped) b.push(['noshot', 'No shooting']);
  }
  if (m.paralysed) b.push(['tfx', 'Paralysed']);
  else if (m.fx.transfix) b.push(['tfx', 'Transfixed']);
  return b;
}
function renderBadges() {
  const box = $('badges'); if (!box || !G) return;
  if (FAST) { box.innerHTML = ''; return; }
  const html = [];
  for (const m of G.models) {
    if (!m.alive) continue;
    const st = badgesOf(m), gk = showGear && G.phase !== 'over' ? gearKeys(m) : [], hero = heroIcon(m);
    if (!st.length && !gk.length && !hero) continue;
    html.push(`<div class="bdg" data-id="${m.id}">${st.map(([c, t]) => `<span class="st ${c}">${t}</span>`).join('')}${gk.length ? `<span class="gk ${m.side}" title="${gk.map(k => GEARNAME[k]).join(', ')}">${gk.map(k => `<svg viewBox="0 0 24 24" aria-label="${GEARNAME[k]}">${GEARSVG[k]}</svg>`).join('')}</span>` : ''}${hero}</div>`);
  }
  box.innerHTML = html.join('');
}
/* a crown over every Hero (a brighter one over the General), so Heroes stand out on the table */
const CROWN = '<path d="M3 17.5h18l1.2-10.5-5.4 4.2L12 4.5l-4.8 6.7L1.8 7z" fill="currentColor"/><rect x="3" y="18.8" width="18" height="2.6" rx=".6" fill="currentColor"/>';
function heroIcon(m) {
  if (!UI.heroes || !isHero(m) || m.ringOn || G.phase === 'over') return '';
  const what = m.general ? 'General' : 'Hero';
  return `<span class="hk ${m.side}${m.general ? ' gen' : ''}" title="${what}: ${esc(nm(m))}"><svg viewBox="0 0 24 24" aria-label="${what}">${CROWN}</svg></span>`;
}
function placeBadges() {
  const box = $('badges'); if (!box || !G) return;
  for (const el of box.children) {
    const m = G.models[+el.dataset.id]; if (!m) continue;
    tmp.set(m.x, baseY(m) + (m.prone ? .7 : m.height + .55), m.z); tmp.project(camera);
    const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05;
    el.style.display = vis ? '' : 'none';
    if (vis) el.style.transform = `translate(${((tmp.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - tmp.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`;
  }
}
function afterAction() { letGoMad(); clearPrev(); refresh(); }

const selG = new THREE.Group(), prevG = new THREE.Group(), measG = new THREE.Group(), backG = new THREE.Group(); scene.add(selG, prevG, measG, backG);
/* the legal Back Away directions for a model that the losing player moves by hand: a gold band just outside its base,
   one 10° piece for each legal line, so no direction goes unmarked and a wide base never hides the marks */
const BACKTAP = Math.PI / 3;   // a tap up to 60° beside a legal line still picks it
function syncBackPick() {
  clearG(backG);
  if (!G || !G.backPick || !G.models[G.backPick.id]) return;
  const m = G.models[G.backPick.id], half = Math.PI / 36, r0 = m.r + .1, r1 = m.r + .5;
  const mat = new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false });
  for (const c of G.backPick.all) {
    const a = Math.atan2(c.x - m.x, c.z - m.z), v = [];
    const at = (t, r) => { const x = m.x + Math.sin(t) * r, z = m.z + Math.cos(t) * r; return [x, heightAt(x, z) + .08, z]; };
    for (let i = 0; i < 4; i++) {
      const t0 = a - half + i * half / 2, t1 = t0 + half / 2;
      v.push(...at(t0, r0), ...at(t0, r1), ...at(t1, r1), ...at(t0, r0), ...at(t1, r1), ...at(t1, r0));
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const piece = new THREE.Mesh(g, mat); piece.renderOrder = 2; backG.add(piece);
  }
}
const clearG = g => { while (g.children.length) { const c = g.children.pop(); c.traverse && c.traverse(o => { o.geometry && o.geometry.dispose(); }); } };
function loop3(cx, cz, r, color, op) { const pts = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; pts.push(new V(x, heightAt(x, z) + .07, z)); } return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: op })); }
function line3(pts, color, op = 1) { return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: op })); }
function groundLine(pts2) { const out = []; for (let i = 1; i < pts2.length; i++) { const [x0, z0] = pts2[i - 1], [x1, z1] = pts2[i]; const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .4)); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; out.push(new V(x, heightAt(x, z) + .1, z)); } } return out; }
function ghost(m, x, z, ok) { const g = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r, .1, 28), new THREE.MeshBasicMaterial({ color: ok ? 0xf3e3b5 : 0xd8432f, transparent: true, opacity: .45, depthWrite: false })); g.position.set(x, heightAt(x, z) + .06, z); return g; }
function updateRings() {
  if (!G) return;
  const ai = blocked();
  for (const m of G.models) {
    const g = objs[m.id]; if (!g) continue; const mt = g.userData.ring.material;
    let act = false;
    if (m.alive && !busy && !ai && mine(m.side)) {
      if (G.phase === 'move') act = !canActivate(m) || G.cur === m.id;
      if (G.phase === 'shoot') act = !canShoot(m);
      if (G.phase === 'deploy') act = canDeployNow(m);
      if (G.hcMove) act = G.hcMove.ids.includes(m.id);
    }
    if (m.id === sel) { mt.color.set(0xf6e6b0); mt.opacity = .95; }
    else if (group.has(m.id) && m.alive) { mt.color.set(0xf6e6b0); mt.opacity = .7; }
    else if (m.id === hov) { mt.color.set(0xffffff); mt.opacity = .5; }
    else if (act) { mt.color.set(SIDE[m.side].hex); mt.opacity = .8; }
    else if (m.prone && m.alive) { mt.color.set(0xe0a030); mt.opacity = .7; }
    else mt.opacity = 0;
  }
}
function updateSelVis() {
  clearG(selG); if (!G) return;
  if (G.phase === 'deploy') for (const s of ['good', 'evil']) { const z = edgeSg(s) * (HALF - zoneDepth() + (zoneDepth() >= HALF ? .12 : 0)); selG.add(line3([[-24, z], [24, z]].map(([x, zz]) => new V(x, heightAt(x, zz) + .08, zz)), SIDE[s].hex, .8)); }
  for (const p of G.powers) if (['dismay', 'blinding'].includes(p.key) && G.models[p.caster].alive) { const c = G.models[p.caster]; selG.add(loop3(c.x, c.z, 6 + c.r, p.key === 'blinding' ? 0xfff6c8 : 0x8a5bd0, .6)); }
  const m = selM(); if (!m || !m.alive || tool === 'eye' || !mine(m.side)) return;
  if (G.phase === 'move' && (!canActivate(m) || G.cur === m.id) && !m.st.moved) {
    selG.add(loop3(m.x, m.z, moveBudget(m) + m.r, 0xf3e3b5, .9));
    const Wm = m.gear.missile && MISSILES[m.gear.missile];
    if (Wm && Wm.bow) selG.add(loop3(m.x, m.z, S(m).mv / 2 + m.r, 0x9fe08a, .95), loop3(m.x, m.z, S(m).mv / 2 + m.r + .06, 0x9fe08a, .6));
    for (const f of supportReach(m)) selG.add(loop3(f.x, f.z, f.r + .12, 0x9fe08a, .9));
    for (const e of alive(other(m.side))) if (hasCZ(e)) selG.add(loop3(e.x, e.z, e.r + 1, 0xd8432f, .5));
  }
  if (G.phase === 'fight' && G.hcMove && G.hcMove.ids.includes(m.id)) {
    // Heroic Combat (or Barge) move: the same reach circle and enemy Control Zones as in the Move Phase
    selG.add(loop3(m.x, m.z, hcMv(m) + m.r, 0xf3e3b5, .9));
    for (const e of alive(other(m.side))) if (hasCZ(e)) selG.add(loop3(e.x, e.z, e.r + 1, 0xd8432f, .5));
  }
  if (G.phase === 'shoot' && !canShoot(m)) selG.add(loop3(m.x, m.z, MISSILES[m.gear.missile].r + m.r, SIDE[m.side].hex, .85));
  if (G.pick && G.pick.caster === m.id && G.pick.rng) selG.add(loop3(m.x, m.z, G.pick.rng + m.r, 0x9fb8ff, .9));
}
function clearPrev() { clearG(prevG); $('tip').hidden = true; }
let touchTip = false;
function tipShow(e, t, bad) {
  const p = $('tip'); p.textContent = t; p.classList.toggle('bad', !!bad); p.hidden = false;
  const up = touchTip || e.pointerType === 'touch';   // above the finger on a touch screen
  p.style.left = Math.max(8, Math.min(e.clientX + (up ? -p.offsetWidth / 2 : 16), innerWidth - p.offsetWidth - 8)) + 'px';
  p.style.top = (up ? Math.max(8, e.clientY - p.offsetHeight - 56) : Math.min(e.clientY + 16, innerHeight - p.offsetHeight - 8)) + 'px';
}

/* ================= Input ================= */
const pickRay = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e) {
  const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); pickRay.setFromCamera(ndc, camera);
  const hm = pickRay.intersectObjects(hitMeshes.filter(h => G.models[h.userData.mid] && G.models[h.userData.mid].alive && !hiddenM(G.models[h.userData.mid])), false)[0], g = pickRay.intersectObjects([ground, ...topMeshes], false)[0];
  return { model: hm ? G.models[hm.object.userData.mid] : null, pt: g ? g.point : null };
}
function select(id) { sel = id; clearPrev(); refresh(); }
async function click(e) {
  if (!G) return;
  if (G.placeW || G.vinePick) {   // the Watcher rises, or a Vine Marker goes, where its player clicks
    const { pt } = pick(e); if (!pt) return;
    if (isGuest()) return NET.send({ t: 'click', mid: null, pt: { x: pt.x, y: pt.y, z: pt.z }, shift: false });
    return clickAt(null, pt, false);
  }
  if (busy && !G.backPick) return;
  const { model, pt } = pick(e);
  if (tool === 'measure') { if (!pt) return; if (!meas.a || meas.b) meas = { a: pt.clone(), b: null }; else meas.b = pt.clone(); drawMeasure(pt); return; }
  if (isGuest()) {
    if (G.phase === 'over' || blocked()) { if (model) { sel = model.id; NETX.lookSel = model.id; clearPrev(); refresh(); } return; }
    NETX.lookSel = null;
    return NET.send({ t: 'click', mid: model ? model.id : null, pt: pt ? { x: pt.x, y: pt.y, z: pt.z } : null, shift: !!e.shiftKey || groupMode });
  }
  return clickAt(model, pt, !!e.shiftKey || groupMode);
}
async function clickAt(model, pt, shift) {
  if (G.dismount != null) { const d = G.models[G.dismount]; if (!d || !canDismount(d)) G.dismount = null; else { if (pt && mine(d.side) && !busy) await doDismount(d, pt.x, pt.z); return; } }
  if (G.placeW) { if (pt && mine(G.models[G.placeW.id].side)) clickWatcher(pt); return; }
  if (G.vinePick) { if (pt && mine(G.models[G.vinePick.caster].side)) clickVine(pt); return; }
  if (G.backPick) {   // a Back Away the losing player makes by hand after a Duel. Checked before blocked(): the NPC can hold the
    // priority in the Fight Phase, which closes the board for every other click, but not this one
    const b = G.backPick, bm = G.models[b.id];
    if (!bm || !mine(bm.side) || !pt) return;
    // the player points the way: the legal line nearest to the direction of the tap is taken (within 60°)
    const ang = (x, z) => Math.atan2(x - bm.x, z - bm.z), a0 = ang(pt.x, pt.z);
    const off = c => { let d = Math.abs(ang(c.x, c.z) - a0) % (2 * Math.PI); return Math.min(d, 2 * Math.PI - d); };
    let best = null, bd = 1e9;
    for (const c of b.all) { const d = off(c); if (d < bd) { bd = d; best = c; } }
    if (!best || Math.hypot(pt.x - bm.x, pt.z - bm.z) < .25) return flash(`Tap beside ${nm(bm)}, on the gold band, to choose where it backs away.`);
    if (bd > BACKTAP) return flash(`${nm(bm)} cannot Back Away in that direction: tap on the gold band.`);
    G.backPick = null; syncBackPick(); netSnapSoon(); b.res(best); return;
  }
  if (G.phase === 'over' || blocked()) { if (model) select(model.id); return; }
  if (G.lightning && pt) { if (!mine('evil')) return; return doLightning(pt); }
  if (G.compel && pt) { if (!mine(G.models[G.compel.caster].side)) return; return doCompel(pt.x, pt.z); }
  if (G.pick && !mine(G.models[G.pick.caster].side)) return;
  if (G.pick && G.pick.key.startsWith('song_') && model) { const c = G.models[G.pick.caster], k = G.pick.key.slice(5), why = songTarget(c, k, model); if (why) return flash(why); return singSong(c, k, model); }
  if (G.pick) {
    if (!model) return flash('Click a model as the target.');
    const c = G.models[G.pick.caster], why = canTarget(c, G.pick.key, model);
    if (why) return flash(why[0].toUpperCase() + why.slice(1) + '.');
    const pk = G.pick; return castResolve(c, pk.key, pk.cv, pk.nd, model);
  }
  const s = selM();
  if (G.phase === 'deploy' && G.dep && G.dep.stage === 'objectives') {
    if (!mine(G.dep.who)) return;
    if (pt && !model) return depPlaceObj(G.dep.who, pt.x, pt.z);
    return;
  }
  if (G.phase === 'deploy' && G.dep && model && mine(model.side) && !canDeployNow(model)) return flash(G.dep.cur && G.dep.cur.side === model.side ? `Only the Warband of ${nm(capOf(G.dep.cur.side, G.dep.cur.wb))} is being deployed now; the others are already placed.` : 'Wait: it is the other army’s turn to deploy.');
  if (G.phase === 'deploy') {
    const prop = !model && pt ? liveProps().find(o => o.owner && mine(o.owner) && (!G.dep || (G.dep.cur && G.dep.cur.side === o.owner && !propHidden(o))) && Math.hypot(pt.x - o.x, pt.z - o.z) <= o.r + .2) : null;
    if (prop && !prop.carried) { G.propSel = prop.id; sel = null; clearGroup(); flash(prop.kind === 'drum' ? 'The Drum: click where it should stand, within 1″ of one of its Drummers.' : prop.kind === 'nest' ? 'The Nest: click anywhere on the table to set it down.' : 'The Mirror: click where it should stand, within 6″ of Galadriel.'); G.ver++; return refresh(); }
    if (G.propSel != null && pt && !model) { const o = liveProps().find(q => q.id === G.propSel); G.propSel = null; if (o) return o.kind === 'drum' ? moveDrum(o, pt.x, pt.z) : o.kind === 'nest' ? moveNest(o, pt.x, pt.z) : moveMirror(o, pt.x, pt.z); }
    if (model) G.propSel = null;
    if (model && shift && mine(model.side)) return toggleGroup(model);
    if (model && mine(model.side)) { if (group.size && !group.has(model.id)) clearGroup(); return select(model.id); }
    if (s && pt && mine(s.side) && !model && canDeployNow(s)) return group.size > 1 && group.has(s.id) && groupList().length > 1 ? groupDeploy(pt.x, pt.z) : deployMove(s, pt.x, pt.z);
    return select(model ? model.id : null);
  }
  if (G.hcMove) {
    if (model && G.hcMove.ids.includes(model.id)) return select(model.id);
    if (s && G.hcMove.ids.includes(s.id) && mine(s.side)) {
      if (model && model.side !== s.side) return hcMoveTo(s, 0, 0, model);
      const sn = !model ? snapTarget(s, pt) : null;   // a click just beside an enemy charges it, as in the Move Phase
      if (sn && sn.kind === 'charge') return hcMoveTo(s, 0, 0, sn.o);
      if (pt) return hcMoveTo(s, pt.x, pt.z);
    }
    return;
  }
  if (model && shift && G.phase === 'move' && mine(model.side)) return toggleGroup(model);
  if (G.phase === 'move' && s && s.alive && s.engine && s.side === G.active && mine(s.side) && !model && pt) return engineOrder(s, pt.x, pt.z);
  if (G.phase === 'move' && s && s.alive && flag(s, 'warBeast') && s.side === G.active && mine(s.side) && !s.st.moved && (!canActivate(s) || G.cur === s.id) && ((model && model.side !== s.side) || (!model && pt))) { const p = model || pt; return doTrample(s, p.x, p.z); }
  if (model) {
    if (group.size && !group.has(model.id)) clearGroup();
    if (s && s.alive && model.side !== s.side && s.side === G.active && mine(s.side)) {
      if (G.phase === 'move' && (!canActivate(s) || G.cur === s.id) && !s.st.moved && !s.prone) {
        if (seesToCharge(s, model) && chargeSpot(s, model, pt)) return doCharge(s, model, false, pt);
        flash(seesToCharge(s, model) ? `${nm(model)} is out of reach.` : `${nm(s)} cannot see ${nm(model)}.`); return select(model.id);
      }
      if (G.phase === 'shoot' && !canShoot(s)) { const i = shotInfo(s, model); if (!i.err) return doShoot(s, model); flash('Cannot shoot: ' + i.err); return select(model.id); }
    }
    if (s && s.alive && model.side === s.side && model !== s && s.side === G.active && mine(s.side) && G.phase === 'move' && (!canActivate(s) || G.cur === s.id) && !s.st.moved && canSpear(s) && (engaged(model) || (s.gear.pike && model.gear.pike && supportingNow(model)))) {
      if (supportSpot(s, model, pt)) return doSupport(s, model, false, pt);
      flash(`${nm(s)} cannot reach a free spot behind ${nm(model)}.`); return;
    }
    if (G.phase === 'fight' && mine(G.priority)) { const f = G.fights.find(f => !f.done && (f.good.includes(model.id) || f.evil.includes(model.id))); if (f) return openCombat(f); }
    return select(model.id);
  }
  if (pt && s && s.alive && G.phase === 'move' && s.side === G.active && mine(s.side) && group.size > 1 && group.has(s.id) && groupList().length > 1) return groupMove(pt.x, pt.z);
  if (pt && s && s.alive && G.phase === 'move' && s.side === G.active && mine(s.side)) {
    const sn = !s.st.moved && (!canActivate(s) || G.cur === s.id) ? snapTarget(s, pt) : null;
    if (sn && sn.kind === 'charge' && seesToCharge(s, sn.o) && chargeSpot(s, sn.o, pt)) return doCharge(s, sn.o, false, pt);
    if (sn && sn.kind === 'support' && supportSpot(s, sn.o, pt)) return doSupport(s, sn.o, false, pt);
    return doMove(s, pt.x, pt.z);
  }
  clearGroup(); select(null);
}
function deployMove(m, x, z) {
  if (m.on != null) m = G.models[m.on];
  if (m.engine && HALF - Math.abs(z) + m.r > 6 + 1e-6) return flash('A Siege Engine is deployed wholly within 6″ of your table edge.');
  if (!inZone(zoneSide(m), x, z, m.r)) return flash(`Outside your deployment zone (${zoneDepth()}″ from your edge).`);
  if (blockedAt(x, z, m)) return flash('There is no room there.');
  const cap = G.models.find(o => o.side === m.side && o.wb === m.wb && o.captain);
  // a War Beast's Commander rides it: his warband deploys round the Beast (within 12" of the Royal War Mûmak: High King of the South)
  const ref = cap.on != null && G.models[cap.on] ? G.models[cap.on] : cap, rng = cap.on != null ? U(cap).outside || 6 : 6;
  if (cap !== m && ref !== m && Math.hypot(x - ref.x, z - ref.z) - ref.r - m.r > rng) return flash(`Must stand within ${rng}″ of ${nm(ref)}.`);
  if (cap === m) { const far = G.models.find(o => o.side === m.side && o.wb === m.wb && o !== m && Math.hypot(o.x - x, o.z - z) - o.r - m.r > 6); if (far) flash(`Careful: ${nm(far)} would then be more than 6″ from the Captain.`); }
  undo.push({ deploy: 1, id: m.id, x: m.x, z: m.z, clean: 1 });
  m.x = x; m.z = z; G.ver++; snap(m); for (const o of ridersOf(m)) snap(o); afterAction();
}
let lastHover = 0;
function hover(e) {
  if (!G) return;
  const now = performance.now(); if (now - lastHover < 40) return; lastHover = now;
  const { model, pt } = pick(e); clearG(prevG); $('tip').hidden = true;
  const nh = model ? model.id : null; if (nh !== hov) { hov = nh; updateRings(); }
  if (tool === 'measure') { if (meas.a && !meas.b && pt) { drawMeasure(pt); tipShow(e, fmt(Math.hypot(pt.x - meas.a.x, pt.z - meas.a.z))); } return; }
  if (busy || blocked()) return;
  if (G.lightning && pt) { const near = alive('evil').find(o => Math.hypot(o.x - pt.x, o.z - pt.z) - o.r < 12); prevG.add(loop3(pt.x, pt.z, 2, near ? 0xd8432f : 0xdfeaff, .9)); return tipShow(e, near ? `too close to ${nm(near)}` : 'lightning here', !!near); }
  if (G.compel && pt) { const t = G.models[G.compel.target], full = G.compel.full, p = findPath(t, pt.x, pt.z, full ? 'move' : 'charge'), half = full === 3 ? moveBudget(t) : full ? S(t).mv : Math.ceil(S(t).mv / 2), bad = p.err || p.cost > half; if (p.pts) prevG.add(line3(groundLine(p.pts), bad ? 0xd8432f : 0x9fb8ff)); prevG.add(ghost(t, pt.x, pt.z, !bad)); return tipShow(e, p.err ? p.err : fmt(p.cost) + ' / ' + fmt(half), !!bad); }
  if (G.pick && model) { const c = G.models[G.pick.caster], why = G.pick.key.startsWith('song_') ? songTarget(c, G.pick.key.slice(5), model) : canTarget(c, G.pick.key, model); return tipShow(e, `${nm(model)} · ${fmt(edge(c, model))}${why ? ' · ' + why : ''}`, !!why); }
  const s = selM();
  if (G.phase === 'deploy' && G.dep && G.dep.stage === 'objectives' && pt && !model && mine(G.dep.who)) { const why = objSpotWhy(pt.x, pt.z); prevG.add(loop3(pt.x, pt.z, OBJR + .1, why ? 0xd8432f : 0xf3e3b5, .95)); prevG.add(loop3(pt.x, pt.z, OBJR + 3, why ? 0xd8432f : 0xf3e3b5, .35)); return tipShow(e, why ? `Not here: ${why}` : `Place objective ${G.obj.length + 1} here`, !!why); }
  if (G.phase === 'deploy' && pt && !model && G.propSel != null) { const o = liveProps().find(q => q.id === G.propSel); if (o && o.kind === 'drum') { const ok = crewOf(o).some(c => Math.hypot(pt.x - c.x, pt.z - c.z) - o.r - c.r <= 1); return tipShow(e, ok ? 'Set the Drum down here' : 'More than 1″ from its Drummers', !ok); } if (o && o.kind === 'nest') return tipShow(e, 'Set the Nest down here', false); if (o) { const gal = alive(o.owner).find(m => m.gear.mirror), ok = !gal || Math.hypot(pt.x - gal.x, pt.z - gal.z) - o.r - gal.r <= 6; return tipShow(e, ok ? 'Set the Mirror down here' : 'More than 6″ from Galadriel', !ok); } }
  if ((!s || !s.alive || !mine(s.side)) && pt && !model && (G.obj || G.props)) { const o = (G.obj || []).concat(G.props || []).find(q => Math.hypot(q.x - pt.x, q.z - pt.z) <= q.r + .4); if (o) return tipShow(e, objTip(o)); }
  if (!s || !s.alive || !mine(s.side)) return;
  if (G.phase === 'deploy' && pt && !model) {
    if (group.size > 1 && group.has(s.id) && groupList().length > 1) { const [cx, cz] = gCen(), dx = pt.x - cx, dz = pt.z - cz; for (const m of groupList()) { const x = m.x + dx, z = m.z + dz; prevG.add(ghost(m, x, z, inZone(m.side, x, z, m.r) && !terrainBlock(x, z, m.r))); } return tipShow(e, `Place the group of ${groupList().length}`); }
    const ok = inZone(s.side, pt.x, pt.z, s.r) && !blockedAt(pt.x, pt.z, s); prevG.add(ghost(s, pt.x, pt.z, ok)); return;
  }
  if (G.hcMove && G.hcMove.ids.includes(s.id)) {
    // the same picture as in the Move Phase: the path, a ghost of the model where it ends, or the charge it makes
    const lim = hcMv(s), sn = !model ? snapTarget(s, pt) : null;
    const chargeT = model && model.side !== s.side ? model : sn && sn.kind === 'charge' ? sn.o : null;
    if (chargeT) {
      const sees = seesToCharge(s, chargeT), c = sees ? chargeSpot(s, chargeT, pt) : null, ok = !!c && c.cost <= lim + 1e-6;
      if (c) prevG.add(line3(groundLine(c.pts), ok ? 0xffc760 : 0xd8432f), ghost(s, c.x, c.z, ok), loop3(chargeT.x, chargeT.z, chargeT.r + .08, 0xffc760, .9));
      tipShow(e, !sees ? 'No line of sight: cannot charge' : !c ? `${nm(chargeT)} is out of reach for a charge` : `Charge ${nm(chargeT)} · ${fmt(c.cost)} / ${fmt(lim)}`, !ok);
    } else if (pt && !model) {
      const p = findPath(s, pt.x, pt.z, 'move'), bad = !!p.err || p.cost > lim + 1e-6;
      if (p.pts) prevG.add(line3(groundLine(p.pts), bad ? 0xd8432f : 0xf3e3b5));
      prevG.add(ghost(s, pt.x, pt.z, !bad));
      tipShow(e, p.err || fmt(p.cost) + ' / ' + fmt(lim), bad);
    }
    return;
  }
  if (s.side !== G.active) return;
  if (G.phase === 'move' && group.size > 1 && group.has(s.id) && groupList().length > 1 && pt && !model) {
    const [cx, cz] = gCen(), plan = groupPlan(pt.x - cx, pt.z - cz, false);
    let n = 0, short = 0;
    for (const p of plan) { prevG.add(ghost(p.m, p.x, p.z, p.k > 0)); if (p.k) { n++; if (p.k < 1) short++; prevG.add(line3(groundLine([[p.m.x, p.m.z], [p.x, p.z]]), p.k === 1 ? 0xf3e3b5 : 0xffc760, .7)); } }
    return tipShow(e, `Group move · ${n} of ${plan.length} models · ${fmt(Math.hypot(pt.x - cx, pt.z - cz))}${short ? ` · ${short} fall short` : ''}${n < plan.length ? ` · ${plan.length - n} stay` : ''}`, n === 0);
  }
  if (G.phase === 'move' && (!canActivate(s) || G.cur === s.id) && !s.st.moved) {
    const sn = !model ? snapTarget(s, pt) : null;
    const chargeT = model && model.side !== s.side ? model : sn && sn.kind === 'charge' ? sn.o : null;
    const supT = model && model.side === s.side && model !== s && canSpear(s) && (engaged(model) || (s.gear.pike && model.gear.pike && supportingNow(model))) ? model : sn && sn.kind === 'support' ? sn.o : null;
    if (chargeT) {
      const sees = seesToCharge(s, chargeT), c = sees ? chargeSpot(s, chargeT, pt) : null;
      if (c) { prevG.add(line3(groundLine(c.pts), 0xffc760), ghost(s, c.x, c.z, true), loop3(chargeT.x, chargeT.z, chargeT.r + .08, 0xffc760, .9)); for (const o of c.also) prevG.add(loop3(o.x, o.z, o.r + .08, 0xffc760, .9)); tipShow(e, `Charge ${nm(chargeT)}${c.also.length ? ' and ' + c.also.map(nm).join(' and ') : ''} · ${fmt(c.cost)}${c.over ? ' · over the barrier: he defends' : ''}${!skipsTests(s) && crossings(s, c.pts).length ? ' · Jump or Climb Test' : ''}${terrorOf(chargeT, s) ? ' · Terror test' : ''}`); }
      else tipShow(e, sees ? `${nm(chargeT)} is out of reach for a charge` : 'No line of sight: cannot charge', true);
    } else if (supT) {
      const c = supportSpot(s, supT, pt);
      if (c) { prevG.add(line3(groundLine(c.pts), 0x9fe08a), ghost(s, c.x, c.z, true), loop3(supT.x, supT.z, supT.r + .08, 0x9fe08a, .9)); tipShow(e, `Support ${nm(supT)} with the spear · ${fmt(c.cost)}`); }
      else tipShow(e, `No free spot behind ${nm(supT)} within reach`, true);
    } else if (pt && !model) {
      const p = findPath(s, pt.x, pt.z, 'move'), b = moveBudget(s), t = !p.err ? endTether(s, pt.x, pt.z) : '', bad = p.err || p.cost > b + 1e-6 || t;
      if (p.pts) prevG.add(line3(groundLine(p.pts), bad ? 0xd8432f : 0xf3e3b5));
      prevG.add(ghost(s, pt.x, pt.z, !bad));
      const cr = p.pts && !skipsTests(s) ? crossings(s, p.pts) : [], jump = cr.length ? (cr[0].kind === 'climb' ? 'Climb Test' : 'Jump Test') : '';
      const Wb = s.gear.missile && MISSILES[s.gear.missile], noShot = Wb && Wb.bow && !p.err && p.cost > S(s).mv / 2 + 1e-6;
      tipShow(e, p.err ? p.err : `${fmt(p.cost)} / ${fmt(b)}${noShot ? ' · cannot shoot after this' : Wb && Wb.bow ? ' · can still shoot' : ''}${t ? ' · ' + t : ''}${jump ? ' · ' + jump : ''}${p.pts && (() => { const a = p.pts.map(q => areaAt(q[0], q[1])).find(a => a && costMul(s, a.x, a.z) !== 1); return a ? ` · ${a.kind === 'wood' ? 'woods count' : TERRAIN_NAME[a.kind] + ' counts'} double` : ''; })()}`, !!bad);
    }
  }
  if (G.phase === 'shoot' && !canShoot(s) && model && model.side !== s.side) {
    const i = shotInfo(s, model);
    for (const r of i.l.rays) prevG.add(line3([r.from, r.to], r.ok ? 0x9fe08a : 0xd8432f, .85));
    const n = i.l.pieces.length + i.inway.length;
    for (const o of i.inway) prevG.add(loop3(o.x, o.z, o.r + .1, 0xffa040, .95));
    tipShow(e, i.err ? i.err : `${fmt(i.r)} · visible ${i.l.vis}/${i.l.total} · ${n ? `${n} In The Way test${n > 1 ? 's' : ''}: ${i.l.pieces.map(p => p.label).concat(i.inway.map(nm)).join(', ')}` : 'clear shot'}${isCav(model) ? (MOUNTS[model.mount.key].monster ? ' · then 5+ rider, 1-4 mount' : ' · then 4+ rider, 1-3 mount') : ''}`, !!i.err);
  }
}
function drawMeasure(pt) {
  clearG(measG); if (!meas.a) return; const b = meas.b || pt;
  measG.add(line3(groundLine([[meas.a.x, meas.a.z], [b.x, b.z]]), 0xfff3c4));
  for (const q of [meas.a, b]) { const s = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff3c4 })); s.position.set(q.x, q.y + .12, q.z); measG.add(s); }
  if (meas.b) flash('Measured: ' + fmt(Math.hypot(b.x - meas.a.x, b.z - meas.a.z)));
}
let down = null; const look = { yaw: 0, pitch: 0, drag: null, save: null, id: null };
let box = null;
addEventListener('pointerdown', e => {
  if (e.target !== cv || !(e.shiftKey || groupMode) || !G || !(G.phase === 'move' || G.phase === 'deploy') || busy || blocked() || (G.phase === 'move' && !mine(G.active)) || tool) return;
  controls.enabled = false; box = { x: e.clientX, y: e.clientY, el: null };
}, true);
addEventListener('pointermove', e => {
  if (!box) return;
  if (!box.el && Math.hypot(e.clientX - box.x, e.clientY - box.y) > 7) { box.el = document.createElement('div'); box.el.id = 'selbox'; document.body.appendChild(box.el); }
  if (box.el) Object.assign(box.el.style, { left: Math.min(box.x, e.clientX) + 'px', top: Math.min(box.y, e.clientY) + 'px', width: Math.abs(e.clientX - box.x) + 'px', height: Math.abs(e.clientY - box.y) + 'px' });
});
addEventListener('pointerup', e => {
  if (!box) return;
  const b = box; box = null; controls.enabled = tool !== 'eye';
  if (!b.el) return;
  b.el.remove();
  const x0 = Math.min(b.x, e.clientX), x1 = Math.max(b.x, e.clientX), y0 = Math.min(b.y, e.clientY), y1 = Math.max(b.y, e.clientY);
  const hit = G.models.filter(m => { if (!m.alive) return false; tmp.set(m.x, heightAt(m.x, m.z) + m.height * .5, m.z).project(camera); const sx = (tmp.x + 1) / 2 * innerWidth, sy = (1 - tmp.y) / 2 * innerHeight; return tmp.z < 1 && sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1; }).filter(groupable);
  b.dragged = 1; down = null;
  { const sm = selM(), sd = groupSide() || (sm && groupable(sm) && hit.includes(sm) ? sm.side : hit[0] && hit[0].side); for (let i = hit.length - 1; i >= 0; i--) if (hit[i].side !== sd) hit.splice(i, 1); }
  if (isGuest()) return NET.send({ t: 'box', ids: hit.map(m => m.id) });
  boxSelect(hit);
});
function boxSelect(hit) {
  if (!hit.length) return flash('No model in the box can move now.');
  const s = selM(); if (!(s && group.has(s.id) && groupable(s) && s.side === hit[0].side)) { group.clear(); if (s && groupable(s) && s.side === hit[0].side) group.add(s.id); }
  for (const m of hit) group.add(m.id);
  if (!selM() || !group.has(sel)) sel = hit[0].id;
  flash(`${groupList().length} models selected. ${matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Click'} the board to move them together.`);
  clearPrev(); refresh();
}
cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && tool !== 'eye') { lastHover = 0; touchTip = true; hover(e); } down = { x: e.clientX, y: e.clientY }; if (tool === 'eye') look.drag = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointermove', e => { if (tool === 'eye') { if (look.drag) { look.yaw -= (e.clientX - look.drag.x) * .005; look.pitch = Math.max(-1.2, Math.min(1.2, look.pitch - (e.clientY - look.drag.y) * .005)); look.drag = { x: e.clientX, y: e.clientY }; applyEye(); } return; } if (e.buttons === 0) hover(e); });
cv.addEventListener('pointerup', e => { if (tool === 'eye') { look.drag = null; return; } const tap = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12; down = null; if (tap) click(e); else if (e.pointerType !== 'mouse') clearPrev(); touchTip = false; });
cv.addEventListener('pointerleave', () => { clearPrev(); if (hov != null) { hov = null; updateRings(); } });
function applyEye() { const m = G.models[look.id], y = heightAt(m.x, m.z) + m.height * .9 + .05; camera.position.set(m.x, y, m.z); camera.lookAt(m.x + Math.sin(look.yaw) * Math.cos(look.pitch), y + Math.sin(look.pitch), m.z + Math.cos(look.yaw) * Math.cos(look.pitch)); }
function setTool(t) {
  if (tool === 'eye' && t !== 'eye') { camera.position.copy(look.save.p); controls.target.copy(look.save.t); controls.enabled = true; const g = objs[look.id]; if (g && G.models[look.id].alive) g.visible = true; camera.lookAt(controls.target); }
  if (tool === 'measure' && t !== 'measure') { meas = { a: null, b: null }; clearG(measG); }
  tool = t;
  if (t === 'eye') {
    const m = selM(); if (!m || !m.alive) { tool = null; flash('First pick a model to look through its eyes.'); renderTop(); return; }
    look.save = { p: camera.position.clone(), t: controls.target.clone() }; look.id = m.id; controls.enabled = false; objs[m.id].visible = false;
    const foe = alive(other(m.side)).sort((a, b) => cdist(a, m) - cdist(b, m))[0]; look.yaw = foe ? Math.atan2(foe.x - m.x, foe.z - m.z) : m.rot; look.pitch = -.06; applyEye();
  }
  clearPrev(); updateSelVis(); renderTop(); renderHint();
}
$('tMeasure').onclick = () => setTool(tool === 'measure' ? null : 'measure');
$('tGroup').onclick = () => { if (!G) return; setTool(null); groupMode = !groupMode; if (!groupMode) clearGroup(); else flash(`Group: ${matchMedia('(pointer: coarse)').matches ? 'tap' : 'click'} your models one by one, or drag a box around them. Then ${matchMedia('(pointer: coarse)').matches ? 'tap' : 'click'} the board to move them together.`); clearPrev(); refresh(); };
$('tEye').onclick = () => setTool(tool === 'eye' ? null : 'eye');
$('tUndo').onclick = () => {
  if (busy || blocked() || !canUndo()) return;
  if (isGuest()) return NET.send({ t: 'undo' });
  doUndo();
};
function doUndo() {
  if (busy || blocked() || !canUndo()) return;
  const u = undo.pop(); if (!u) return;
  if (u.grp) {
    const all = [u]; while (undo.length && undo[undo.length - 1].grp === u.grp) all.push(undo.pop());
    for (const v of all) { const m = G.models[v.id]; m.x = v.x; m.z = v.z; if (v.drum) { const o = G.props.find(p => p.id === v.drum.id); if (o) { o.x = v.drum.x; o.z = v.drum.z; } } if (!v.deploy) { m.rot = v.rot; m.st = JSON.parse(v.prev); if (m.st.act === 1) delete m.st.act; { const e = G.log.shift(), i = logHist.indexOf(e); if (i >= 0) logHist.splice(i, 1); } } snap(m); }
    if (!u.deploy) { G.cur = null; renderLog(); logViewSoon(); }
    G.ver++; sel = u.id; flash(`Group of ${all.length} put back.`); return afterAction();
  }
  const m = G.models[u.id]; m.x = u.x; m.z = u.z;
  if (u.drum) { const o = G.props.find(p => p.id === u.drum.id); if (o) { o.x = u.drum.x; o.z = u.drum.z; } }
  if (!u.deploy) { m.rot = u.rot; m.st = JSON.parse(u.prev); if (u.t) { const e = G.models[u.t.id]; e.rot = u.t.rot; snapRot(e); } G.cur = m.id; m.st.act = 1; { const e = G.log.shift(), i = logHist.indexOf(e); if (i >= 0) logHist.splice(i, 1); } renderLog(); logViewSoon(); }
  G.ver++; snap(m); sel = m.id; afterAction();
}
$('tView').onclick = e => { e.stopPropagation(); const m = $('viewMenu'); m.hidden = !m.hidden; $('tView').setAttribute('aria-expanded', String(!m.hidden)); };
$('viewMenu').addEventListener('change', e => { const k = e.target.dataset.view; if (!k) return; UI[k] = e.target.checked; saveUI(); applyView(); });
addEventListener('pointerdown', e => { if (!$('viewMenu').hidden && !e.target.closest('#viewMenu,#tView')) { $('viewMenu').hidden = true; $('tView').setAttribute('aria-expanded', 'false'); } }, true);
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { UI[b.dataset.close] = false; saveUI(); applyView(); });
$('logFold').onclick = () => { UI.logFold = !UI.logFold; saveUI(); applyView(); };
$('toast').onclick = () => { $('toast').hidden = true; UI.dice = true; saveUI(); applyView(); };
applyView();
/* the starting view from one side's edge: as on a wide screen, but moved back until the whole width of the table fits
   (on a phone held upright the table was cut off at both sides) */
function homeCam(side) {
  const sg = edgeSg(side || 'good'), tgt = new V(0, 0, 2 * sg), dir = new V(0, 38, 35 * sg).normalize();
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  const corners = [[-HALF, -HALF], [HALF, -HALF], [-HALF, HALF], [HALF, HALF]].map(([x, z]) => new V(x, 0, z));
  let d = Math.hypot(38, 35);
  for (; d < 200; d += 1) {
    camera.position.copy(tgt).addScaledVector(dir, d); camera.lookAt(tgt); camera.updateMatrixWorld();
    if (corners.every(c => Math.abs(c.clone().project(camera).x) <= .96)) break;
  }
  controls.maxDistance = Math.max(95, d + 10); scene.fog.near = Math.max(90, d + 40); scene.fog.far = Math.max(180, d + 130);
  camera.position.copy(tgt).addScaledVector(dir, d); controls.target.copy(tgt); camera.lookAt(tgt);
  return d;
}
$('tCam').onclick = () => { setTool(null); homeCam(humanSide() || 'good'); };
$('next').onclick = async () => {
  if (!G || busy || (aiBusy && !(G.compel && G.compel.done))) return;
  if (G.phase === 'over') return toMenu();
  if (blocked()) return;
  $('next').disabled = true;
  if (isGuest()) return NET.send({ t: 'next' });
  try { await pressNext(); } finally { refresh(); }
};
async function pressNext() {
  if (!G || busy || (aiBusy && !(G.compel && G.compel.done)) || G.phase === 'over' || blocked()) return;
  if (G.phase === 'deploy' && G.dep) {
    const D = G.dep;
    if (D.stage === 'warbands' && D.cur && mine(D.cur.side)) return depDone(D.cur.side);
    if (D.stage === 'objectives') return flash('Click the table to place the objective.');
    return;
  }
  if (NET && G.phase === 'deploy') {
    const me = actor || NET.side, bad = deployProblems(me); if (bad) return flash(bad);
    G.depReady = G.depReady || {}; G.depReady[me] = 1; undo = undo.filter(u => G.models[u.id].side !== me);
    log(`${SIDE[me].naam} has finished deploying.`, me);
    if (!G.depReady[other(me)]) { refresh(); return; }
  }
  await advance();
}
function deployProblems(side, wb) {
  for (const o of liveProps().filter(o => o.kind === 'mirror')) { if (side && o.owner !== side) continue; const gal = alive(o.owner).find(m => m.gear.mirror); if (gal && Math.hypot(o.x - gal.x, o.z - gal.z) - o.r - gal.r > 6) return 'The Mirror of Galadriel must stand within 6″ of her.'; }
  for (const m of G.models) {
    if (side && m.side !== side) continue;
    if (wb != null && m.wb !== wb) continue;
    if (hiddenM(m) || m.reserve) continue;
    const cap = leaderOf(m);
    if (!inZone(zoneSide(m), m.x, m.z, m.r)) return `${nm(m)} stands outside the deployment zone.`;
    if (cap !== m && Math.hypot(m.x - cap.x, m.z - cap.z) - cap.r - m.r > 6) return `${nm(m)} stands more than 6″ from ${nm(cap)}.`;
  }
  return '';
}
$('hMenu').onclick = () => toMenu();
$('turn').addEventListener('click', e => { if (e.target.closest('#objBar') && G && !busy && $('modal').hidden) showScore(); });
function toMenu() { setTool(null); $('hud').hidden = true; $('modal').hidden = true; window.showScreen('scrMenu'); }
$('markers').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; if (isGuest()) return NET.send({ t: 'fight', k: +b.dataset.f }); openCombat(G.fights[+b.dataset.f]); });
function escape() { if (blocked()) return; if (G.compel && G.compel.done) { const d = G.compel.done; G.compel = null; d(); } if (G.pick || G.compel || G.lightning) { G.pick = null; G.compel = null; G.lightning = null; refresh(); } if (group.size || groupMode) { clearGroup(); groupMode = false; refresh(); } }
addEventListener('keydown', e => {
  if (!G || $('hud').hidden) return;
  if (e.key === 'Escape') { if (isGuest()) NET.send({ t: 'esc' }); else escape(); setTool(null); }
  else if (!$('modal').hidden) return;
  else if (e.key === 'm') setTool(tool === 'measure' ? null : 'measure'); else if (e.key === 'e') setTool(tool === 'eye' ? null : 'eye'); else if (e.key === 'g') $('tGroup').click();
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

/* ================= Render loop ================= */
const tmp = new V(); let lastRender = 0;
function frame() {
  requestAnimationFrame(frame); const now = performance.now();
  for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i], k = Math.min(1, (now - tw.t0) / tw.dur); tw.fn(k); if (k >= 1) { tweens.splice(i, 1); tw.done && tw.done(); } }
  if (FAST && now - lastRender < 400) return; lastRender = now;
  if (window.FigModel) FigModel.lod(camera);
  if (tool !== 'eye') controls.update();
  const placed = [];
  if (G) document.querySelectorAll('.mk').forEach(b => {
    const f = G.fights[+b.dataset.f]; if (!f) return; const ms = f.good.concat(f.evil).map(i => G.models[i]).filter(m => m.alive); if (!ms.length) { b.hidden = true; return; }
    tmp.set(ms.reduce((a, m) => a + m.x, 0) / ms.length, 0, ms.reduce((a, m) => a + m.z, 0) / ms.length); tmp.y = heightAt(tmp.x, tmp.z) + 2.6; tmp.project(camera);
    b.hidden = tmp.z > 1; let px = (tmp.x + 1) / 2 * innerWidth, py = (1 - tmp.y) / 2 * innerHeight;
    for (let k = 0; k < 8 && placed.some(([qx, qy]) => Math.abs(qx - px) < 120 && Math.abs(qy - py) < 44); k++) py -= 46;
    placed.push([px, py]); b.style.left = px + 'px'; b.style.top = py + 'px';
  });
  if (G) for (const m of G.models) if (m.on != null && m.alive) {
    const g = objs[m.id], bg = objs[m.on]; if (!g || !bg) continue;
    const [lx, lz, ly] = (window.FigModel && FigModel.seat(m, G.models[m.on])) || seatOf(m), r = bg.rotation.y, c = Math.cos(r), sn = Math.sin(r);
    g.position.set(bg.position.x + lz * sn + lx * c, bg.position.y + ly, bg.position.z + lz * c - lx * sn); g.rotation.y = r;
  }
  placeBadges();
  updateFlames(now);
  seeThroughTrees();
  renderer.render(scene, camera);
}
frame();

/* ================= Start and resume ================= */
window.startGame = (roster, opts = {}) => {
  FAST = !!opts.fast; NET = opts.net || null; logHist = []; rollHist = []; actor = null; rsel = null; rgroup.clear(); netOverShown = false;
  if (!opts.training) dropSave();
  buildArmies(roster); sel = null; undo = []; pending = null; G.training = !!opts.training; G.onOver = opts.onOver || null;
  G.gid = Date.now().toString(36) + Math.random().toString(36).slice(2, 7); G.started = Date.now(); G.rng = Math.floor(Math.random() * 2 ** 32) | 0;
  if (window.WTUSE && !G.training && !(isAI('good') && isAI('evil'))) {
    const mode = NET ? 'online' : (isAI('good') || isAI('evil')) ? 'npc' : 'hotseat';
    WTUSE.start(mode, G.scen, ['good', 'evil'].filter(s => !isAI(s)).map(s => G.sides[s].key));
  }
  buildFigures(); $('hud').hidden = false;
  // sculpted models for the units of this battle, loaded after the battle has started; figures already on the table are rebuilt when they arrive
  if (window.FigModel) { const gid0 = G.gid; FigModel.load(G.models.map(m => m.uid)).then(() => { if (G.gid !== gid0) return; objSig = null; G.models.forEach(m => { const o = objs[m.id]; if (o && FigModel.stale(m, o)) refigure(m); }); }); }
  log(`${G.sides.good.naam} against ${G.sides.evil.naam} – ${SCENARIOS.find(s => s.id === roster.scenario).name} on ${MAP.name}, ${roster.limit} points.`);
  if (G.training) tray('Deployment', [{ label: 'The NPC trains against itself', side: 'n', dice: [] }]);
  homeCam(humanSide() || 'good');
  if (window.AI) AI.beginGame(G.ctrl, !!opts.training);
  refresh();
  const sar = alive('evil').find(m => flag(m, 'deceit')), foes = alive('good').filter(isHero);
  if (sar && foes.length) {
    const setD = id => { G.sides.evil.deceit = id; log(`Saruman whispers lies about ${nm(G.models[id])}.`, 'evil'); refresh(); };
    if (isAI('evil')) setD(window.AI ? AI.deceit(foes) : foes[0].id);
    else { const g0 = G; ask(`<h3>Saruman’s Deceit</h3><p>Choose one enemy Hero. He suffers -1 on Resist dice against Saruman’s powers.</p><div class="choice">${foes.map(f => `<button data-v="${f.id}">${esc(nm(f))}</button>`).join('')}</div>`, 'evil').then(r => { setD(+r.v); if (G === g0) depStart(); }); return; }
  }
  depStart();
};
window.stopGame = () => { if (G) { G.onOver = null; G.phase = 'over'; } FAST = false; };
/* Hero portraits for the army builder: the model as it stands on the table, drawn once on a small
   canvas of its own and kept as a picture. */
const portraits = new Map();
let pRenderer = null, pScene = null, pCam = null;
window.WT_PORTRAIT = (side, uid, optIds = []) => {
  const key = side + '|' + uid + '|' + optIds.join(','), done = portraits.get(key);
  if (done) return done;
  // the sculpted model of this unit is still loading: draw the old figure now, and the new one when it has arrived
  const tb = window.FigFiles && FigFiles.table()[UNITS[uid].warBeast], pu = tb && tb.ridden ? UNITS[uid].warBeast : uid;   // a Troll Brute's entry shows the beast with its rider
  const pend = !!(window.FigModel && FigModel.pending(pu));
  if (pend) FigModel.load([pu]).then(() => { portraits.delete(key); const img = document.querySelector('img.portrait[data-portrait="' + key + '"]'); if (img) img.src = WT_PORTRAIT(side, uid, optIds); });
  if (!pRenderer) {
    pRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    pRenderer.setSize(160, 160); pRenderer.outputEncoding = THREE.sRGBEncoding; pRenderer.toneMapping = THREE.ACESFilmicToneMapping; pRenderer.toneMappingExposure = 1.15;
    pScene = new THREE.Scene();
    pScene.add(new THREE.HemisphereLight(0xeae4d2, 0x2a2622, .7));
    const key = new THREE.DirectionalLight(0xffe2b5, 1.9); key.position.set(-3, 5, 6); pScene.add(key);
    const rimL = new THREE.DirectionalLight(0xe2c37f, 1.3); rimL.position.set(4, 3, -5); pScene.add(rimL);
    pCam = new THREE.PerspectiveCamera(30, 1, .05, 100);
  }
  // makeModel works on G.models; give it an empty game of its own so the real one is untouched
  const real = G, u = UNITS[uid];
  G = { models: [], fx: {} };
  let m;
  try { m = pu !== uid ? makeModel(side, pu, 0, [], { ridden: 1 }) : makeModel(side, uid, 0, optIds.map(id => u.opts.find(o => o.id === id)).filter(Boolean)); } finally { G = real; }
  const fig = buildFigure(m); fig.rotation.y = .35; pScene.add(fig);
  const box = new THREE.Box3().setFromObject(fig), h = box.max.y - box.min.y;
  const big = h > 2.2 || m.mount, r = big ? h * .42 : h * .3, cy = box.max.y - (big ? h * .4 : h * .26);
  const dist = r / Math.tan(15 * Math.PI / 180);
  pCam.position.set(0, cy + r * .25, dist); pCam.lookAt(0, cy, 0);
  pRenderer.render(pScene, pCam);
  const url = pRenderer.domElement.toDataURL('image/png');
  pScene.remove(fig);
  if (!pend) portraits.set(key, url);
  return url;
};
window.resumeGame = () => { if (!live() && !restoreBattle()) return; $('hud').hidden = false; refresh(); if (G.phase === 'over') showOver(); if (G.phase === 'deploy' && G.dep && $('modal').hidden) { G.dep.asking = 0; depContinue(); } };
window.claude?.hot?.snapshot?.(() => (G && !busy && !G.duel && !G.training && !NET ? { G } : { G: null }));
const boot = d => { if (d && d.G && d.G.models && d.G.v === 3) { takeBattle(d.G); setTimeout(() => window.refreshResume && window.refreshResume(), 0); } };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});


/* ================= Keeping the battle: it is saved in this browser and survives a refresh ================= */
const SAVE = 'wartable-battle';
const live = () => !!G && G.phase !== 'over' && !G.training && !G.left;
/* A battle can only be picked up between two actions. Everything the game waits for in the middle of one is
   a dialog, a pause, a moving figure or a click on the table, so without any of those it is a safe moment. */
const quiet = () => live() && ['deploy', 'move', 'shoot', 'fight'].includes(G.phase) && !busy && !aiBusy && !pending && !G.backPick && !asleep && !tweens.length && !G.duel && !G.compel && !G.lightning && !G.placeW && !G.vinePick && !(G.phase === 'deploy' && G.dep && G.dep.asking);
let saveDue = false, saveT = 0;
function saveSoon() { if (!live() || isGuest()) return; saveDue = true; if (!saveT) saveT = setTimeout(saveTry, 60); }
function saveTry() { saveT = 0; if (saveDue && live() && !saveBattle()) saveT = setTimeout(saveTry, 200); }
function saveBattle() {
  if (!quiet() || isGuest()) return false;
  saveDue = false;
  const rec = { at: Date.now(), g: G, log: logHist, rolls: rollHist, ai: window.AI && AI.keep ? AI.keep() : null, net: isHost() && window.WTNET ? WTNET.keep() : null };
  const put = o => { try { localStorage.setItem(SAVE, JSON.stringify(o, (k, v) => k === 'onOver' || k === 'pick' ? undefined : v)); return true; } catch (e) { return false; } };
  // a full browser store: keep the battle without the long list of rolls
  if (!put(rec)) put(Object.assign(rec, { rolls: [], log: [] }));
  try { sessionStorage.setItem('wartable-tab', 'battle'); } catch (e) { }
  return true;
}
function dropSave() { saveDue = false; try { localStorage.removeItem(SAVE); } catch (e) { } }
function readSave() {
  let r = null; try { r = JSON.parse(localStorage.getItem(SAVE)); } catch (e) { }
  // a battle from a version of the game that no longer fits is left alone
  if (!r || !r.g || r.g.v !== 3 || !Array.isArray(r.g.models) || !r.g.models.every(m => UNITS[m.uid]) || !['good', 'evil'].every(s => r.g.sides[s] && ARMY[r.g.sides[s].key])) return null;
  return r;
}
function takeBattle(g, r = {}) {
  FAST = false; NET = null; actor = null; sel = null; rsel = null; undo = []; group.clear(); rgroup.clear(); focusF = null; markHover = null; busy = false; pending = null; netOverShown = false;
  spotCache.clear(); holdCache = null; objSig = '';
  G = g; G.duel = null; G.pick = null; G.compel = null; G.lightning = null; G.onOver = null; if (G.rng == null) G.rng = Math.floor(Math.random() * 2 ** 32) | 0;
  setMap(G.map);
  logHist = r.log && r.log.length ? r.log : G.log.slice().reverse(); rollHist = r.rolls || [];
  if (window.AI && AI.restore) AI.restore(r.ai, G.ctrl);
  buildFigures(); renderLog();
}
function restoreBattle() {
  const r = readSave(); if (!r) return false;
  try { takeBattle(r.g, r); } catch (e) { console.warn('the saved battle could not be opened', e); G = null; dropSave(); return false; }
  $('modal').hidden = true; tray('The battle goes on', [{ label: G.turn ? `Turn ${G.turn}, right where it was saved` : 'Deployment, right where it was saved', side: 'n', dice: [] }]);
  if (r.net && window.WTNET) NET = WTNET.rehost(r.net);
  homeCam((NET && NET.side) || humanSide() || 'good');
  return true;
}
/* for the menu: the battle that Continue opens */
window.WTSAVE = {
  get live() { return live(); },
  info() { const r = live() ? { g: G, at: Date.now() } : readSave(); return r && { at: r.at, turn: r.g.turn, good: r.g.sides.good.naam, evil: r.g.sides.evil.naam, online: !!r.net }; },
  now: saveBattle, get quiet() { return quiet(); }
};
addEventListener('pagehide', () => { if (saveDue) saveBattle(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && saveDue) saveBattle(); });

/* ================= The full log: every line and every roll, by turn ================= */
const PH_NAME = { deploy: 'Deployment', priority: 'Priority', move: 'Move phase', shoot: 'Shoot phase', fight: 'Fight phase', end: 'End phase', over: 'After the battle' };
let lvT = 0;
function logViewSoon() { if ($('logView').hidden || lvT) return; lvT = setTimeout(() => { lvT = 0; renderLogView(); }, 120); }
function renderLogView() {
  if (!G) return;
  const dice = $('lvDice').checked;
  const items = logHist.map(e => ({ at: e.at || 0, turn: e.turn, ph: e.ph, e })).concat(dice ? rollHist.map(r => ({ at: r.at, turn: r.turn, ph: r.ph, r })) : []);
  items.sort((a, b) => a.at - b.at);
  const turns = new Map();
  for (const it of items) { const k = it.turn == null ? 0 : it.turn; if (!turns.has(k)) turns.set(k, []); turns.get(k).push(it); }
  const keys = [...turns.keys()].sort((a, b) => b - a);
  const dieTxt = (v, ok) => `<b class="ld ${ok === true ? 'y' : ok === false ? 'n' : ''}">${v}</b>`;
  const rollLine = g => `<li class="lr ${g.side || ''}"><span>${esc(g.label)}</span> ${g.dice.map((v, i) => dieTxt(v, g.oks ? g.oks[i] : g.ok)).join('')}${g.res ? ` <i>${esc(g.res)}</i>` : ''}</li>`;
  $('lvBody').innerHTML = keys.length ? keys.map(k => {
    let ph = null;
    const rows = turns.get(k).map(it => {
      let h = '';
      if (it.ph && it.ph !== ph) { ph = it.ph; h += `<li class="lph">${esc(PH_NAME[ph] || ph)}</li>`; }
      if (it.e) return h + `<li class="le ${it.e.s || ''}">${esc(it.e.t)}</li>`;
      return h + `<li class="lroll"><span class="lt">${esc(it.r.title)}</span><ul>${it.r.groups.map(rollLine).join('')}</ul></li>`;
    }).join('');
    return `<section class="lturn"><h5>${k ? 'Turn ' + k : 'Before the battle'}</h5><ul>${rows}</ul></section>`;
  }).join('') : '<p class="muted">Nothing has happened yet.</p>';
}
function openLogView(on) {
  const v = $('logView'); v.hidden = !on; $('tLog').classList.toggle('on', on); $('tLog').setAttribute('aria-expanded', String(on));
  if (on) { renderLogView(); $('lvBody').scrollTop = 0; }
}
$('tLog').onclick = () => openLogView($('logView').hidden);
$('lvClose').onclick = () => openLogView(false);
$('lvDice').onchange = () => renderLogView();

/* ================= Online play: one screen runs the game, the other is a window onto it ================= */
const NETX = { undo: null, lookSel: null };
const peerSide = () => NET ? other(NET.side) : null;
function setSelFor(side, id) { if (isHost() && side === peerSide()) rsel = id; else sel = id; }
const netJSON = () => JSON.stringify(G, (k, v) => (k === 'duel' || k === 'onOver' || k === 'rng') ? undefined : k === 'log' && Array.isArray(v) ? v.slice(0, 60) : v);
let snapT = 0;
function netSnapSoon() { if (!isHost() || snapT) return; snapT = setTimeout(netSnapNow, 30); }
function netSnapNow() {
  clearTimeout(snapT); snapT = 0; if (!isHost() || !G) return;
  NET.send({ t: 'snap', g: netJSON(), sel: rsel, group: [...rgroup], focus: focusF ? G.fights.indexOf(focusF) : -1, busy, undo: undoSide() });
}
function withActor(fn) {
  const hs = sel, hg = [...group];
  sel = rsel; group.clear(); rgroup.forEach(i => group.add(i)); actor = peerSide();
  let r;
  try { r = fn(); } finally {
    rsel = sel; rgroup.clear(); group.forEach(i => rgroup.add(i));
    sel = hs; group.clear(); hg.forEach(i => group.add(i)); actor = null;
    setTimeout(() => { clearPrev(); refresh(); }, 0);
  }
  return r;
}
function boxVals() { return [...$('box').querySelectorAll('input,select')].map(i => ({ name: i.name || i.id, type: i.type, value: i.value, checked: !!i.checked })); }
function applyOwner() {
  if (!NET) return;
  const box = $('box'); box.querySelectorAll('.netwait').forEach(x => x.remove());
  const own = el => { const mg = el.closest('[data-might]'); return mg ? G.models[+mg.dataset.might].side : askOwner; };
  for (const el of box.querySelectorAll('button,input,select')) {
    if (el.dataset.peek != null) continue;
    const o = own(el); if (o === 'any' || o === 'local' || o === NET.side) continue;
    if (!el.dataset.lock) { el.dataset.lock = '1'; el.disabled = true; }
  }
  if (askOwner === 'good' || askOwner === 'evil') { if (askOwner !== NET.side) box.insertAdjacentHTML('beforeend', `<p class="netwait">Waiting for your opponent (${SIDE[askOwner].naam})…</p>`); }
}
let mirrorT = 0;
function mirrorSoon() {
  if (!isHost() || mirrorT) return;
  mirrorT = setTimeout(() => { mirrorT = 0; if (!isHost()) return; NET.send({ t: 'modal', html: $('box').innerHTML, hidden: $('modal').hidden || askOwner === 'local', owner: askOwner, dock: $('modal').classList.contains('dock') }); }, 20);
}
new MutationObserver(mirrorSoon).observe($('box'), { childList: true, subtree: true, attributes: true, characterData: true });
new MutationObserver(mirrorSoon).observe($('modal'), { attributes: true });
// guest: a click in the dialog goes to the screen that runs the game
$('box').addEventListener('click', e => {
  if (!NET || e.target.closest('[data-peek]')) return;
  if (e.target.closest('[data-lock]')) { e.stopImmediatePropagation(); return; }
  if (!isGuest() || askOwner === 'local') return;
  e.stopImmediatePropagation();
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  NET.send({ t: 'boxclick', v: b.dataset.v != null ? b.dataset.v : null, might: b.dataset.might != null ? b.dataset.might : null, id: b.id || null, vals: boxVals() });
}, true);
function netBoxClick(m) {
  if ($('modal').hidden) return;
  const box = $('box'); let el = null;
  if (m.might != null) el = box.querySelector(`[data-might="${m.might}"]`);
  else if (m.id) el = box.querySelector('#' + CSS.escape(m.id));
  else if (m.v != null) el = [...box.querySelectorAll('[data-v]')].find(x => x.dataset.v === m.v);
  if (!el) return;
  const o = el.closest('[data-might]') ? G.models[+el.closest('[data-might]').dataset.might].side : askOwner;
  if (!(o === 'any' || o === peerSide())) return;
  if (o === peerSide()) for (const v of m.vals || []) {
    for (const i of box.querySelectorAll('input,select')) {
      if ((i.name || i.id) !== v.name) continue;
      if (i.type === 'radio') { if (i.value === v.value) i.checked = v.checked; }
      else if (i.type === 'checkbox') i.checked = v.checked;
      else i.value = v.value;
    }
  }
  if (el.dataset.lock) { delete el.dataset.lock; el.disabled = false; }
  el.click();
}
function netHostMsg(m) {
  if (!G || !isHost()) return;
  const busyNote = () => NET.send({ t: 'flash', text: 'One moment…' });
  switch (m.t) {
    case 'click': { if (busy && !G.backPick) return busyNote(); const model = m.mid != null ? G.models[m.mid] : null, pt = m.pt ? new V(m.pt.x, m.pt.y, m.pt.z) : null; return withActor(() => clickAt(model, pt, !!m.shift)); }
    case 'card': if (busy) return busyNote(); return withActor(() => { sel = m.mid; return cardAct(m.act, G.models[m.mid]); });
    case 'next': if (busy || aiBusy) return busyNote(); return withActor(() => pressNext().finally(() => refresh()));
    case 'undo': return withActor(() => doUndo());
    case 'esc': return withActor(() => escape());
    case 'box': return withActor(() => { if ((G.phase === 'deploy' || (G.phase === 'move' && mine(G.active))) && !blocked()) boxSelect(m.ids.map(i => G.models[i]).filter(groupable)); });
    case 'fight': return withActor(() => { if (G.phase === 'fight' && !busy && mine(G.priority) && !blocked() && G.fights[m.k]) openCombat(G.fights[m.k]); });
    case 'boxclick': return netBoxClick(m);
    case 'resync': netSnapNow(); clearTimeout(mirrorT); mirrorT = 0; mirrorSoon(); return;
  }
}
function netApply(m) {
  const ng = JSON.parse(m.g), og = G;
  G = ng;
  if (og && JSON.stringify(og.edge || null) !== JSON.stringify(ng.edge || null)) homeCam(NET.side);
  const newMap = MAP.id !== ((window.MAPS || {})[G.map] ? G.map : 'classic'); setMap(G.map);
  if (newMap || !og || og.models.length !== ng.models.length || !Object.keys(objs).length) buildFigures();
  else for (const n of ng.models) {
    const o = og.models[n.id];
    if ((o.mount && o.mount.key) !== (n.mount && n.mount.key) || o.uid !== n.uid) { sizeModel(n); refigure(n); continue; }
    if (o.alive && !n.alive) { visKill(n); continue; }
    if (!o.alive && n.alive) { refigure(n); continue; }
    if (!n.alive) continue;
    if (Math.hypot(n.x - o.x, n.z - o.z) > .01) animPath(n, [[o.x, o.z], [n.x, n.z]]);
    else if (n.rot !== o.rot) snapRot(n);
    if (n.prone !== o.prone) setProne(n);
  }
  if (NETX.lookSel == null) sel = m.sel;
  group.clear(); for (const i of m.group || []) group.add(i);
  busy = !!m.busy; NETX.undo = m.undo;
  const ff = m.focus >= 0 ? G.fights[m.focus] : null;
  if (ff && (!focusF || focusF.k !== ff.k)) focusFight(ff); else if (!ff && focusF) unfocusFight(); else if (ff) focusF = ff;
  const lastN = logHist.length ? logHist[logHist.length - 1].n || 0 : 0;
  for (const e of G.log.slice().reverse()) if ((e.n || 0) > lastN) logHist.push(e);
  logViewSoon();
  renderLog(); clearPrev(); refresh();
  if (G.phase === 'over' && G.over && !netOverShown) { netOverShown = true; if (window.WTNET) WTNET.over(); recordBattle(); showOver(); }
}
function netModal(m) {
  if (askOwner === 'local' && !$('modal').hidden) return;
  askOwner = m.owner || 'any';
  const box = $('box'); box.innerHTML = m.html;
  box.querySelectorAll('[data-lock]').forEach(el => { el.removeAttribute('data-lock'); el.disabled = false; });
  box.querySelectorAll('.netwait').forEach(x => x.remove());
  $('modal').classList.toggle('dock', !!m.dock);
  $('modal').hidden = !!m.hidden;
  applyOwner();
}
function netGuestMsg(m) {
  if (!isGuest()) return;
  if (m.t === 'snap') return netApply(m);
  if (!G) return;
  if (m.t === 'modal') return netModal(m);
  if (m.t === 'tray') return tray(m.title, m.groups, m.keep, m.at);
  if (m.t === 'flash') return flash(m.text);
}
window.WTGAME = {
  hostStart(roster, net) { startGame(roster, { net }); return { t: 'snap', g: netJSON(), sel: null, group: [], focus: -1, busy: false, undo: null }; },
  guestStart(net, snap) {
    NET = net; G = null; FAST = false; actor = null; sel = null; group.clear(); undo = []; netOverShown = false; logHist = []; rollHist = []; askOwner = 'any'; NETX.lookSel = null;
    for (const k in objs) { scene.remove(objs[k]); delete objs[k]; } hitMeshes.length = 0;
    $('modal').hidden = true; $('hud').hidden = false;
    netApply(snap);
    homeCam(NET.side);
    tray('Deployment', [{ label: 'Adjust your deployment, then press Deployment done', side: 'n', dice: [] }]);
    refresh();
    // the sculpted models for this battle's units: a guest never runs startGame, so load them here as the host does
    if (window.FigModel) FigModel.load(G.models.map(m => m.uid)).then(() => { if (!G) return; objSig = null; G.models.forEach(m => { const o = objs[m.id]; if (o && FigModel.stale(m, o)) refigure(m); }); });
  },
  hostMsg: netHostMsg, guestMsg: netGuestMsg,
  testClick(mid, pt) { const model = mid != null ? G.models[mid] : null; if (isGuest()) { if (blocked()) { sel = mid; NETX.lookSel = mid; return; } NETX.lookSel = null; return NET.send({ t: 'click', mid, pt, shift: false }); } return clickAt(model, pt ? new V(pt.x, 0, pt.z) : null, false); },
  resync() { if (isHost()) { netSnapNow(); clearTimeout(mirrorT); mirrorT = 0; mirrorSoon(); } else if (isGuest()) NET.send({ t: 'resync' }); },
  snap() { return { t: 'snap', g: netJSON(), sel: rsel, group: [...rgroup], focus: focusF ? G.fights.indexOf(focusF) : -1, busy, undo: undoSide() }; },
  sig() { return G ? [G.ver, G.turn, G.phase, G.active, G.priority, G.cur, G.fights.filter(f => f.done).length].join('|') : ''; },
  get running() { return !!G && !!NET && G.phase !== 'over'; },
  get side() { return NET && NET.side; },
  stop() { if (G) G.left = 1; if (isHost()) dropSave(); NET = null; }
};

/* Engine interface for the NPC */
window.ENGINE = {
  canAmbush, ambushPieces, ambushPlans, ambushMen, ambushEdge, mercenaryAmbush, nextMove, clickAt,
  hornOfGorgoroth, raiseTheBanners, courageBonus, secondBreakfast, bannerFor, mightDonor,
  brokenMind, madden, sane, canTake, lend, giveBack, armySide, standing, bondKiller, issueChallenge, allianceMod, mType, doomOn, doomStop,
 poisonNow, richesBeyond, sigilsOn, rappelOK, rappelDown, serpentTarget, imposingPresence, lordOfBlades, newCommander, courage,
 courageAuto, thrown, canSpear,
  get G() { return G; }, get TREE_FADE() { return TREE_FADE; }, piercingCry, chargeOfEorl, intTest, corrupted, forcedCharges, hammerhandHorn, elvenArms, baneOf, galadrielsLocks, mountLoosesRider, lookToTheSun, deathCry, deepHorn, passengerOff, passLeft, horseOffers, takeHorse, finishActivation, askMight, seatPassenger, casualties, whipsFree, ringNeed, castWill, banishWill, willOfEvilEnd, temptationOfSauron, fellLight, kardushRites, crownFire, hordesOfMordor, riderOrMount, finishGame, unbrokenWhy, homeCam, camera, depPlaceObj, depDone, canDeployNow, hiddenM, objSpotWhy, edgeSg, depContinue, propHidden, fromTheDeep, brokenNow, heroicCost, canDeclare, letGoTarget, letHimGo, letHimGoDeclare, andFlame, burnAblaze, applyPower, woundRoll, kill, drumFor, dragTo, startShootPhase, refigure, riseWatcher, tentacleSpot, smother, isDrummer, drumPlaying, inRuins, burnSupplies, scoreVP, dominance, canSing, singSong, lorienMod, mirrorPrio, isAI, other, S, U, alive, edge, cdist, touching, engaged, hasCZ, canSee, los, findPath, chargeSpot, moveBudget, endTether,
  canActivate, canShoot, shotInfo, shootNeed, castable, canTarget, thrown, seesToCharge, canSee, hatredOf, dominance, voiceStart, courageBonus, shotsAllowed, doMove, doCharge, pluck, doShoot, standUp, beginActivation, finishActivation, castResolve, voiceStart, vineSpotFor, clickVine, askVineSpot,
  woundNeed, easier, isCav, isHero, isMonster, flag, kwHas, might, will, heightAt, inWood, inZone, blockedAt, terrorOf, courageAuto, courageBonus, partD, crossings, obstacle, LEDGES, DOORS, levelAt, doorOf, overSpot, linkOn, czStops, holders, landedFoe, skipsTests, kin, unmask, foesOf, barrierOf, canDismount, doDismount, throwStop, doBarge,
  doBackAway, dropSpot, barrierOf, pickBackAway, backAwayAll, crawl, polyLen, startHcMove, declareHeroics, peekHero, peekBack, askFate, askMight, castMenu, get selG() { return selG; }, get backG() { return backG; },   // Back Away, Make Way and the Heroic Combat move (tests)
  cavCharging, best, leader, topF, spendMight, hcMoveTo, hcMv, pushOut, doCompel, doBarge, doHurl, doRend, stampedeTest, allianceMod, sleep, refresh, get FAST() { return FAST; }, LOWWALLS, WALLS, HALF, AREAS, TREES, ROCKS, HILLS, areaAt, inDifficult, setMap, get MAP() { return MAP; }, get dbg() { return { busy, aiBusy, modal: !$('modal').hidden, sel, cur: G && G.cur }; }, snap, get cam() { return { camera, controls }; }, supportSpot, doSupport, snapTarget, badgesOf, supportReach, contactSpots, spotCache, tray, die, get UI() { return UI; }, applyView,
  /* used by the automated tests */
  canShoot, poisonNow, costMul, pathCost, objPoints, objHolder, objCount, casualties, pairCombats, openCombat, hasShield, setupObjectives, courage, foresight, drumsDeep, drumsInTheDeep, allianceMod, allianceRe, takeShards, endPhase, figureOpacity: id => { let o = 1; const g = objs[id]; if (g && g.userData.body) g.userData.body.traverse(x => { if (x.isMesh) for (const mt of [].concat(x.material)) o = Math.min(o, mt.transparent ? mt.opacity : 1); }); return o; }, d6, newTurn, challengeTargets, issueChallenge, chalFoe, fireOK, getFire, fireObj, shieldReady, shieldShootable, aimShield, animosity, scoutsMod, uglukStart, cunningMind, resolveDuel, flagOf: flag, invokeBruinen, bruinenSpots, stanceRe, armyResist, freePoints, resist, mType, mustCharge, ringPut, ringOff, sauronsWill, setGhost, canRing,
  moveGreatEye, greatEyeRing, eyeNear, eyeSpots, eyeScore, doSiegeShot, aiEngines, moveEngine, engineMoveWhy, siegeInfo, siegeFiring, disableEngines, inArc, flingBack, ballistaeAssault, mindlessTest, smokeBombed,
  doTrample, runStampede, stampedes, stampedeTest, tramplePath, syncAboard, ridersOf, seatOf, chargedStr, howdahGone, beastSlain, fallFrom, aimHowdah, startMovePhase,
  unitWith, wound, knockDown, flushThrown, mountLoosesRider, doSupport, supportSpot, canSpear, supportingNow, outnumbered, engaged, thrown, afterObstacle, obstacleTests, breathFire, placeNests, moveNest, goldSetup, goldPickup, goldDeath, reclaimGold, lustTargets, goldVP, hoardGold, hoardRoll, cannotGetOut, backAwaySpot, canWill, durburzWill, callousLeadership, survivalInstinct, afterStrikes, doMaw, doMomentum, makeModel, marauderLoss, marauderThrown, deathTouch, paralyse, paralyseRecover, sizeModel, select, figure: id => objs[id], canChangeForm, changeForm, formSpot, berserkTarget, heroicFor, heroicOrder, startFightPhase, nextShoot, looseList, shootBar, ursineFury, greatResilience, doCrush, bannerFor, kitOf, passBanner, nextMove, heroIcon
};

}
