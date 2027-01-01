/* War Table – sculpted figures per unit type. */
const MATS = {};
let ENVT = null;
function envMap() {
  const renderer = window.WT_RENDERER;
  if (ENVT || !renderer) return ENVT;
  // a soft studio around the figures, so metal has something to reflect
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene();
  const sg = new THREE.SphereGeometry(40, 32, 16), col = [], p = sg.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 40; const c = y > 0 ? new THREE.Color().lerpColors(new THREE.Color(0x8d8578), new THREE.Color(0xf3ead8), Math.pow(y, .6)) : new THREE.Color().lerpColors(new THREE.Color(0x6a6254), new THREE.Color(0x2a231c), -y); col.push(c.r, c.g, c.b); }
  sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  es.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [x, y, z, w, h] of [[-18, 22, 14, 16, 10], [20, 14, -10, 10, 8], [0, 30, -18, 20, 6]]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xfff6e4, side: THREE.DoubleSide })); b.position.set(x, y, z); b.lookAt(0, 0, 0); es.add(b); }
  ENVT = pm.fromScene(es, .04).texture; pm.dispose();
  return ENVT;
}
window.WT_ENVMAP = envMap;   // js/scenery.js (water) and js/figmodel.js (the sculpted figures) reflect the same surroundings
function M(c, o) {
  const k = c + (o ? JSON.stringify(o, (key, v) => v && v.isTexture ? v.uuid : v) : '');
  if (MATS[k]) return MATS[k];
  const m = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .72, metalness: 0, flatShading: false }, o || {}));
  if (m.metalness > .3) { m.envMap = envMap(); m.envMapIntensity = .9; }
  return MATS[k] = m;
}
/* small canvas textures: cloth weave, chain mail, leather, brushed steel */
const TX = {};
function ctex(key, w, h, draw, rep) {
  if (TX[key]) return TX[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return TX[key] = t;
}
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const weaveTex = () => ctex('weave', 64, 64, (x, w, h) => {
  x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < h; i += 2) { x.fillStyle = `rgba(0,0,0,${.03 + rnd() * .05})`; x.fillRect(0, i, w, 1); }
  for (let i = 0; i < w; i += 2) { x.fillStyle = `rgba(255,255,255,${.03 + rnd() * .05})`; x.fillRect(i, 0, 1, h); }
  for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(0,0,0,${rnd() * .08})`; x.fillRect(rnd() * w, rnd() * h, 2, 1); }
}, [3, 3]);
const mailTex = () => ctex('mail', 64, 64, (x, w, h) => {
  x.fillStyle = '#2b2d30'; x.fillRect(0, 0, w, h);
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
    const cx = c * 8 + (r % 2) * 4, cy = r * 8;
    x.strokeStyle = '#1a1b1d'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy + 1, 3.6, 0, 7); x.stroke();
    x.strokeStyle = r % 2 ? '#c9ced4' : '#b4bac1'; x.lineWidth = 1.6; x.beginPath(); x.arc(cx, cy, 3.4, 0, 7); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(cx - 2, cy - 3, 2, 1);
  }
}, [5, 5]);
const leatherTex = () => ctex('leather', 64, 64, (x, w, h) => {
  x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 500; i++) { const v = rnd(); x.fillStyle = v > .5 ? `rgba(255,255,255,${rnd() * .18})` : `rgba(0,0,0,${rnd() * .2})`; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1); }
}, [2, 2]);
const steelTex = () => ctex('steel', 64, 64, (x, w, h) => {
  x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(0,0,0,${rnd() * .12})`; x.lineWidth = 1; const y = rnd() * h; x.beginPath(); x.moveTo(rnd() * w, y); x.lineTo(rnd() * w, y + (rnd() - .5) * 6); x.stroke(); }
  for (let i = 0; i < 20; i++) { x.fillStyle = `rgba(60,40,20,${rnd() * .12})`; x.beginPath(); x.arc(rnd() * w, rnd() * h, 1 + rnd() * 4, 0, 7); x.fill(); }
}, [1, 1]);
const CLOTH = c => M(c, { map: weaveTex(), roughness: .93 });
const MAIL = (dark) => M(dark ? 0x77706a : 0xffffff, { map: mailTex(), metalness: .7, roughness: .45 });
const FLAT = c => M(c, { flatShading: true, roughness: .8 });
const METAL = () => M(0xc4cad1, { map: steelTex(), metalness: .85, roughness: .3 });
const DARKMETAL = () => M(0x5a554f, { map: steelTex(), metalness: .7, roughness: .42 });
const GOLD = () => M(0xd6ad52, { metalness: .9, roughness: .28 });
const SILVER = () => M(0xe2e4e6, { metalness: .9, roughness: .22 });
const ELVGOLD = () => M(0xb8975c, { map: steelTex(), metalness: .85, roughness: .3 });
const LEAF = () => M(0x4f6a3a, { roughness: .6, metalness: .1 });
const LEATHER = () => M(0x5a3d27, { map: leatherTex(), roughness: .82 });
const DLEATHER = () => M(0x3a281a, { map: leatherTex(), roughness: .85 });
function part(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
  o.castShadow = o.receiveShadow = true; return o;
}
const G3 = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  // segment counts are capped: small parts on a tabletop do not need more, and phones thank us
  cyl: (t, b, h, s = 10, open = false, ts = 0, tl = Math.PI * 2) => new THREE.CylinderGeometry(t, b, h, Math.min(s, Math.max(t, b) > .2 ? 24 : 12), 1, open, ts, tl),
  sph: (r, w = 10, h = 8, ...rest) => new THREE.SphereGeometry(r, Math.min(w, r > .2 ? 16 : r > .06 ? 12 : 7), Math.min(h, r > .2 ? 12 : r > .06 ? 9 : 5), ...rest),
  cone: (r, h, s = 10) => new THREE.ConeGeometry(r, h, s),
  cap: (r, l, s = 6) => new THREE.CapsuleGeometry(r, l, 2, Math.min(s * 2, 10)),
  tor: (r, t, a = Math.PI * 2) => new THREE.TorusGeometry(r, t, t < .01 ? 3 : 5, r > .2 ? 28 : 16, a),
  lathe: (pts, seg = 16, ts = 0, tl = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), Math.min(seg, 16), ts, tl)
};
/* a flat shape with thickness, UVs spread over its outline (for shields, blades, feathers) */
function slab(shape, depth, bevel = .006) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 6 });
  geo.computeBoundingBox(); const b = geo.boundingBox, uv = geo.attributes.uv, p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y));
  geo.translate(0, 0, -depth / 2);
  return geo;
}
/* limb from a to b */
function limb(a, b, r, mat, r2) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const geo = r2 ? G3.cyl(r2, r, L, 10) : G3.cap(r, Math.max(.001, L - r * 2 + .02), 5);
  const m = part(geo, mat);
  m.position.copy(A.clone().add(B).multiplyScalar(.5));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}
let SHMAT = null;
const SHADOW_ONLY = () => SHMAT || (SHMAT = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
/* bake all meshes of a figure into one mesh per material: many details, few draw calls */
function mergeInto(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), buckets = new Map();
  root.traverse(o => { if (o.isMesh && o.material && o.material.visible !== false) { const k = o.material.uuid; if (!buckets.has(k)) buckets.set(k, { mat: o.material, list: [] }); buckets.get(k).list.push(o); } });
  const out = [];
  for (const { mat, list } of buckets.values()) {
    let n = 0; const parts = [];
    for (const o of list) {
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (!g.attributes.normal) g.computeVertexNormals();
      parts.push(g); n += g.attributes.position.count;
    }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let off = 0;
    for (const g of parts) { const c = g.attributes.position.count; P.set(g.attributes.position.array, off * 3); N.set(g.attributes.normal.array, off * 3); U.set(g.attributes.uv.array, off * 2); off += c; g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; out.push(mesh);
  }
  // one invisible mesh of everything casts the shadow, so the shadow pass draws each figure once
  let tot = 0; for (const m of out) tot += m.geometry.attributes.position.count;
  const SP = new Float32Array(tot * 3); let o2 = 0; for (const m of out) { SP.set(m.geometry.attributes.position.array, o2); o2 += m.geometry.attributes.position.array.length; m.castShadow = false; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(SP, 3)); sg.computeBoundingSphere();
  const shadow = new THREE.Mesh(sg, SHADOW_ONLY()); shadow.castShadow = true; shadow.receiveShadow = false;
  for (const c of [...root.children]) root.remove(c);
  for (const m of out) root.add(m);
  root.add(shadow);
  return root;
}

/* Palet per volk */
/* Hooks for figure files that load after this one (js/models-mordor.js): extra helms, shield faces,
   banner devices, whole figures, riders and mounts, keyed by the names used in UNITS[..].look and MOUNTS[..].look */
const HELMS = {}, SHIELDS = {}, BANNERS = {}, FIGS = {}, RIDERS = {}, BEASTS = {}, ARMS = {}, BARDING = {};
const armyKeyOf = m => (window.ENGINE && ENGINE.G && ENGINE.G.sides && ENGINE.G.sides[m.side] ? ENGINE.G.sides[m.side].key : '');
const STYLES = {
  gondor:        { skin: 0xd9a582, body: 'metal', tabard: 0x1a1c21, trim: 0x8e9399, legs: 0x2a2b2e, boots: 0x3a2a1e, helm: 'gondor', hair: 0x3b2a1e, pauldron: 1 },
  rangerGondor:  { skin: 0xd9a582, body: 0x4a3a28, tabard: 0x3a4a2e, legs: 0x3a3226, boots: 0x3a2a1e, helm: 'none', hair: 0x3b2a1e, cape: 0x33452c, lining: 0x2a3524, straps: 1 },
  gondorCaptain: { skin: 0xd9a582, body: 'metal', tabard: 0x15171b, emblem: 0xf2f0ea, trim: 0xb9bec4, legs: 0x2a2b2e, boots: 0x3a2a1e, helm: 'gondorCrest', helmMetal: 'silver', hair: 0x3b2a1e, cape: 0x15171b, capeTrim: 0x9aa0a6, lining: 0x22252b, pauldron: 1 },
  king:          { skin: 0xd9a582, body: 'metal', tabard: 0x121318, emblem: 0xd6ad52, emblemCol: 0xd6ad52, trim: 0xc9a24e, legs: 0x23252a, boots: 0x3a281a, helm: 'none', hair: 0x2c2018, cape: 0x14151a, capeTrim: 0xb8913f, lining: 0x1d2a55, crown: 1, beard: .05, pauldron: 1, longHair: 1, gilt: 1 },
  rohan:         { skin: 0xdcae86, body: 0x6a5641, tabard: 0x2f5d32, legs: 0x4a3a2a, boots: 0x3a2a1c, helm: 'rohan', hair: 0xc9a25a, longHair: 1 },
  rohanCaptain:  { skin: 0xdcae86, body: 'metal', tabard: 0x2f5d32, legs: 0x4a3a2a, boots: 0x3a2a1c, helm: 'rohanCrest', hair: 0xc9a25a, cape: 0x2f5d32, longHair: 1 },
  rohanLord:     { skin: 0xdcae86, body: 'metal', tabard: 0x23472a, legs: 0x3d3022, boots: 0x3a2a1c, helm: 'rohanCrest', hair: 0xb98d48, cape: 0x23472a, beard: .05, pauldron: 1, longHair: 1 },
  dunland:       { skin: 0xd6a47e, body: 0x5c4630, tabard: 0x6e5236, legs: 0x5d4a36, boots: 0x6b5845, bootFur: 1, helm: 'none', hair: 0x3a2618, fur: 0x8f7a5c, furCollar: 1, beard: .13, longHair: 1, wild: 1, bareArms: 1, woad: 0x2f5a8a, straps: 1 },
  dunlandChief:  { skin: 0xd6a47e, body: 0x4f3b28, tabard: 0x6a2a1e, legs: 0x4e3d2c, boots: 0x6b5845, bootFur: 1, helm: 'horned', hair: 0x2a1c12, fur: 0xa08a68, furCollar: 1, beard: .17, longHair: 1, wild: 1, bareArms: 1, woad: 0x2f5a8a, cape: 0x5a4632, straps: 1, torc: 1 },
  grima:         { skin: 0xdccab2, body: 0x16151a, tabard: 0x16151a, legs: 0x16151a, boots: 0x111111, helm: 'none', hair: 0x0f0e10, robe: 0x17161b, hunch: .22, longHair: 1 },
  orcWarrior:    { skin: 0x6f7a4c, body: 'dark', tabard: 0x4a2a1c, legs: 0x2d261f, boots: 0x1b1714, helm: 'orc', hair: 0x111111, hunch: .34, orc: 1, rags: 0x4a2a1c, bareArms: 1, straps: 1, spad: 1 },
  orcCaptain:    { skin: 0x6f7a4c, body: 'dark', tabard: 0x5a1f17, legs: 0x2d261f, boots: 0x1b1714, helm: 'orcCrest', hair: 0x111111, hunch: .26, orc: 1, pauldron: 1, rags: 0x5a1f17, cape: 0x3a1a12 },
  urukScout:     { skin: 0x3d2a21, body: 0x2c231d, tabard: 0x1c1714, legs: 0x1e1915, boots: 0x120f0d, helm: 'uruk', hair: 0x0d0b0a, hunch: .14, orc: 1, bareArms: 1, straps: 1, plates: 1, handFace: 0, ironArms: 1, spad: 1, strips: 1 },
  urukCaptain:   { skin: 0x3d2a21, body: 'dark', tabard: 0x1c1714, legs: 0x1e1915, boots: 0x120f0d, helm: 'none', hair: 0x0d0b0a, hunch: .1, orc: 1, handFace: 1, longHair: 1, pauldron: 1, plates: 1, bareArms: 1, cape: 0x1a1512, ironArms: 1, strips: 1 },
  dolAmroth:     { skin: 0xd9a582, body: 'metal', tabard: 0x2b4f8a, emblem: 0xf2f0ea, legs: 0x26304a, boots: 0x1d1a18, helm: 'swan', hair: 0x2c2018 },
  dolAmrothMan:  { skin: 0xd9a582, body: 'metal', tabard: 0x2b4f8a, legs: 0x26304a, boots: 0x1d1a18, helm: 'swanPlain', hair: 0x2c2018, straps: 1 },
  dolAmrothCaptain: { skin: 0xd9a582, body: 'metal', tabard: 0x2b4f8a, emblem: 0xf2f0ea, trim: 0xd8d4c8, legs: 0x26304a, boots: 0x2a2018, helm: 'swan', hair: 0x2c2018, cape: 0x1f3a6a, capeTrim: 0xd8d4c8, lining: 0x1a2f55, pauldron: 1 },
  dolAmrothLord: { skin: 0xd9a582, body: 'metal', tabard: 0x2b4f8a, emblem: 0xf2f0ea, trim: 0xd8d4c8, legs: 0x26304a, boots: 0x2a2018, helm: 'none', hair: 0x1f1712, longHair: 1, cape: 0x1f3a6a, capeTrim: 0xd8d4c8, lining: 0xe8e4da, pauldron: 1, circlet: 1, beard: .05 },
  citadel:       { skin: 0xd9a582, body: 'metal', tabard: 0x111216, emblem: 0xf2f0ea, trim: 0xc4c8cc, legs: 0x1c1d21, boots: 0x2a2018, helm: 'gondorCrest', helmMetal: 'silver', hair: 0x3b2a1e, cape: 0x111215, capeTrim: 0xb0b5ba, lining: 0x1b1d22, pauldron: 1 },
  twin:          { skin: 0xead0b0, body: 'metal', tabard: 0x4a4060, legs: 0x2e2a3a, boots: 0x2a2228, helm: 'none', hair: 0x1a1410, longHair: 1, elf: 1, cape: 0x3a3450, pauldron: 1, circlet: 1 },
  dunlending:    { skin: 0xd6a47e, body: 0x4e3c2c, tabard: 0x7a3a24, legs: 0x4a3a2a, boots: 0x3a2a1c, helm: 'dunHelm', hair: 0x2a1c12, beard: .1, fur: 0x6b5845, straps: 1, plates: 0 },
  dunlendingChief: { skin: 0xd6a47e, body: 'metal', tabard: 0x6a2a1a, legs: 0x4a3a2a, boots: 0x3a2a1c, helm: 'dunCrest', hair: 0x24180f, beard: .15, fur: 0x7a6650, cape: 0x4e2418, pauldron: 1 },
  frida:         { skin: 0xdcae8a, body: 'metal', tabard: 0x7a2e22, legs: 0x4a3a2a, boots: 0x3a2a1c, helm: 'none', hair: 0xa8642c, longHair: 1, braid: 1, fur: 0x8a7458, cape: 0x5a2a1e },
  gorulf:        { skin: 0xd09a74, body: 'metal', tabard: 0x5a3020, legs: 0x3e3022, boots: 0x2e2419, helm: 'none', hair: 0x2a1c12, beard: .2, bald: 1, fur: 0x5a4a3a, furCollar: 1, bareArms: 1, woad: 0x2f5a8a, straps: 1 },
  thrydan:       { skin: 0xd6a47e, body: 'metal', tabard: 0x4e2a1c, legs: 0x3e3022, boots: 0x2e2419, helm: 'none', hair: 0x1e140c, beard: .17, longHair: 1, fur: 0x8d8a84, furCollar: 1, cape: 0x6e6b66, pauldron: 1 },
  /* The Beornings: big, wild-haired men in rough wool and furs, bare-armed, with axes */
  beorn:         { skin: 0xc99470, body: 0x4b3a2a, tabard: 0x5c4630, legs: 0x3e3123, boots: 0x3a2a1c, bootFur: 1, helm: 'none', hair: 0x2b2420, beard: .14, longHair: 1, wild: 1, fur: 0x3a2e24, furCollar: 1, bareArms: 1, straps: 1, bracers: 1 },
  grimbeorn:     { skin: 0xcf9b76, body: 0x5a4430, tabard: 0x6a4e32, legs: 0x463626, boots: 0x3a2a1c, bootFur: 1, helm: 'none', hair: 0x5a3a20, beard: .16, longHair: 1, wild: 1, fur: 0x6e5236, furCollar: 1, bareArms: 1, straps: 1, cape: 0x4a3826, bracers: 1 },
  beorning:      { skin: 0xd2a07c, body: 0x6a5236, tabard: 0x5e4a34, legs: 0x4a3b2a, boots: 0x3a2a1c, bootFur: 1, helm: 'none', hair: 0x4a321e, beard: .12, longHair: 1, wild: 1, fur: 0x7a6248, furCollar: 1, bareArms: 1, straps: 1 },
  /* Lurtz's and Uglúk's Scouts */
  lurtz:         { skin: 0x34241c, body: 'dark', tabard: 0x161210, legs: 0x1a1613, boots: 0x100d0b, helm: 'none', hair: 0x0d0b0a, hunch: .06, orc: 1, handFace: 1, pauldron: 1, plates: 1, bareArms: 1, ironArms: 1, straps: 1, strips: 1 },
  ugluk:         { skin: 0x3d2a21, body: 'dark', tabard: 0x221a15, legs: 0x1e1915, boots: 0x120f0d, helm: 'uruk', hair: 0x0d0b0a, hunch: .1, orc: 1, plates: 1, pauldron: 1, cape: 0x2a1f18, lining: 0x3a2a1e, ironArms: 1, bareArms: 1, strips: 1 },
  mauhur:        { skin: 0x3a2820, body: 'skin', tabard: 0x2a1d16, legs: 0x1e1915, boots: 0x120f0d, helm: 'none', hair: 0x0d0b0a, hunch: .14, orc: 1, bareArms: 1, handFace: 1, wild: 1, longHair: 1, straps: 1, plates: 1, fur: 0x2e261e, furCollar: 1 },
  urukDrummer:   { skin: 0x3d2a21, body: 0x2c231d, tabard: 0x1c1714, legs: 0x1e1915, boots: 0x120f0d, helm: 'none', hair: 0x0d0b0a, hunch: .12, orc: 1, bareArms: 1, straps: 1, handFace: 1, longHair: 1, ironArms: 1, strips: 1 },
  grishnakh:     { skin: 0x8c9177, body: 'dark', tabard: 0x2b2520, legs: 0x241f1b, boots: 0x141110, helm: 'none', hair: 0x101010, hunch: .46, orc: 1, rags: 0x3a3028, bareArms: 1, straps: 1, pauldron: 1 },
  snaga:         { skin: 0x6f7a4c, body: 'dark', tabard: 0x3a2418, legs: 0x2d261f, boots: 0x1b1714, helm: 'orc', hair: 0x111111, hunch: .32, orc: 1, rags: 0x3a2418, pauldron: 1, straps: 1, cape: 0x2a1c14 },
  vrasku:        { skin: 0x3d2a21, body: 'dark', tabard: 0x1c1714, legs: 0x1e1915, boots: 0x120f0d, helm: 'uruk', hair: 0x0d0b0a, hunch: .1, orc: 1, plates: 1, pauldron: 1, cape: 0x221c18, straps: 1, ironArms: 1, bareArms: 1, strips: 1 },
  goblin:        { skin: 0x8b8f78, body: 'dark', tabard: 0x2e2620, legs: 0x26211c, boots: 0x161311, helm: 'orc', hair: 0x101010, hunch: .42, orc: 1, rags: 0x332a22, bareArms: 1, straps: 1, spad: 1 },
  goblinCaptain: { skin: 0x8b8f78, body: 'dark', tabard: 0x3e1c16, legs: 0x26211c, boots: 0x161311, helm: 'orcCrest', hair: 0x101010, hunch: .34, orc: 1, pauldron: 1, rags: 0x3e1c16, cape: 0x24180f },
  goblinShaman:  { skin: 0x8b8f78, body: 'dark', tabard: 0x3a3226, legs: 0x26211c, boots: 0x161311, helm: 'none', hair: 0x101010, hunch: .46, orc: 1, rags: 0x4a4030, bones: 1, fur: 0x2a241e, furCollar: 1, longHair: 1 },
  prowler:       { skin: 0x8b8f78, body: 'skin', tabard: 0x1f1a16, legs: 0x1f1a16, boots: 0x141110, helm: 'none', hair: 0x101010, hunch: .5, orc: 1, bareArms: 1, straps: 1, wild: 1, rags: 0x1f1a16 },
  drummer:       { skin: 0x8b8f78, body: 'dark', tabard: 0x2e2620, legs: 0x26211c, boots: 0x161311, helm: 'none', hair: 0x101010, hunch: .38, orc: 1, rags: 0x332a22, bareArms: 1, straps: 1, longHair: 1 },
  blackshield:   { skin: 0x8b8f78, body: 'dark', tabard: 0x121110, legs: 0x151312, boots: 0x0e0d0c, helm: 'orcCrest', hair: 0x101010, hunch: .3, orc: 1, plates: 1, pauldron: 1, ironArms: 1 },
  blackshieldCaptain: { skin: 0x8b8f78, body: 'dark', tabard: 0x121110, legs: 0x151312, boots: 0x0e0d0c, helm: 'orcCrest', hair: 0x101010, hunch: .26, orc: 1, plates: 1, pauldron: 1, ironArms: 1, cape: 0x1a1210 },
  durburz:       { skin: 0x7f8670, body: 'dark', tabard: 0x4a1a12, legs: 0x26211c, boots: 0x161311, helm: 'orcCrest', hair: 0x101010, hunch: .3, orc: 1, pauldron: 1, plates: 1, rags: 0x4a1a12, cape: 0x2a1610, ironArms: 1 },
  ashrak:        { skin: 0x7c8270, body: 'dark', tabard: 0x1c1a16, legs: 0x1e1b17, boots: 0x121110, helm: 'none', hair: 0x0c0c0c, hunch: .44, orc: 1, rags: 0x2a2620, bones: 1, fur: 0x26221c, furCollar: 1, longHair: 1, cape: 0x14120f },
  druzhag:       { skin: 0x8f9178, body: 'dark', tabard: 0x2e2a20, legs: 0x26211c, boots: 0x161311, helm: 'none', hair: 0x0c0c0c, hunch: .5, orc: 1, rags: 0x3a3426, bones: 1, fur: 0x3a3024, furCollar: 1, longHair: 1 },
  groblog:       { skin: 0x8b8f78, body: 'dark', tabard: 0x121110, legs: 0x151312, boots: 0x0e0d0c, helm: 'orcCrest', hair: 0x101010, hunch: .24, orc: 1, plates: 1, pauldron: 1, ironArms: 1, cape: 0x2a1a12 },
  blackshieldShaman: { skin: 0x8b8f78, body: 'dark', tabard: 0x1a1612, legs: 0x151312, boots: 0x0e0d0c, helm: 'none', hair: 0x101010, hunch: .38, orc: 1, bones: 1, fur: 0x1e1a16, furCollar: 1, longHair: 1, plates: 1 },
  orcShaman:     { skin: 0x6f7a4c, body: 'dark', tabard: 0x4a3a24, legs: 0x2d261f, boots: 0x1b1714, helm: 'none', hair: 0x111111, hunch: .4, orc: 1, rags: 0x5a4a30, bones: 1, fur: 0x2a241e, furCollar: 1, longHair: 1 },
  urukShaman:    { skin: 0x3a2820, body: 0x2c231d, tabard: 0x2a1d16, legs: 0x1e1915, boots: 0x120f0d, helm: 'none', hair: 0x0d0b0a, hunch: .16, orc: 1, bareArms: 1, sleeve: 0x2c231d, handFace: 1, bones: 1, rags: 0x3a2a1e, longHair: 1 },
  feral:         { skin: 0x3a2820, body: 'skin', tabard: 0x2a1d16, legs: 0x1e1915, boots: 0x120f0d, helm: 'none', hair: 0x0d0b0a, hunch: .2, orc: 1, bareArms: 1, handFace: 1, wild: 1, longHair: 1, straps: 1 },
  galadriel:     { skin: 0xf0dcc4, body: 0xeeebe3, tabard: 0xeeebe3, legs: 0xeeebe3, boots: 0xe8e4da, helm: 'none', hair: 0xe9d396, longHair: 1, elf: 1, robe: 0xf1eee7, sash: 0xd9d3c2, gown: 1, circlet: 1, eyes: 0x3a5a7a },
  celeborn:      { skin: 0xecd6bc, body: 0xbfc2c8, tabard: 0xbfc2c8, legs: 0xbfc2c8, boots: 0x6a6a70, helm: 'none', hair: 0xeceae2, longHair: 1, elf: 1, robe: 0xc4c7cd, sash: 0x8e939b, circlet: 1, cape: 0x4e5664, capeTrim: 0xc9ccd2, lining: 0xc9ccd2 },
  stormcaller:   { skin: 0xecd2b4, body: 0x8e9a88, tabard: 0x8e9a88, legs: 0x8e9a88, boots: 0x5a5040, helm: 'none', hair: 0xd8c08a, longHair: 1, elf: 1, robe: 0x95a08e, sash: 0x5f6b58, circlet: 1, cape: 0x6e7a68, lining: 0xc8cbb8, leafBrooch: 1 },
  haldir:        { skin: 0xecd2b4, body: 'elfgold', tabard: 0x2c3743, trim: 0xb8975c, legs: 0x2a2f36, boots: 0x4a3a2a, helm: 'none', hair: 0xe3c98a, longHair: 1, elf: 1, cape: 0x3b4654, lining: 0x5e6656, leafBrooch: 1, pauldron: 1 },
  galadhrim:     { skin: 0xecd2b4, body: 'elfgold', tabard: 0x2c3743, trim: 0xb8975c, legs: 0x2a2f36, boots: 0x4a3a2a, helm: 'galadhrim', hair: 0xd9bd7e, elf: 1, cape: 0x3b4654, lining: 0x4a5462, leafBrooch: 1 },
  galadhrimCaptain: { skin: 0xecd2b4, body: 'elfgold', tabard: 0x2c3743, trim: 0xb8975c, legs: 0x2a2f36, boots: 0x4a3a2a, helm: 'galadhrimCrest', hair: 0xd9bd7e, elf: 1, cape: 0x34404e, capeTrim: 0xb8975c, lining: 0x55606e, leafBrooch: 1, pauldron: 1 },
  courtGuard:    { skin: 0xecd2b4, body: 'elfgold', tabard: 0x223049, trim: 0xd9cfae, legs: 0x23283a, boots: 0x4a3a2a, helm: 'galadhrimCrest', hair: 0xd9bd7e, elf: 1, cape: 0xe4e0d4, lining: 0x223049, pauldron: 1 },
  rumil:         { skin: 0xecd2b4, body: 'elfgold', tabard: 0x2c3743, trim: 0xb8975c, legs: 0x2a2f36, boots: 0x4a3a2a, helm: 'galadhrim', hair: 0xcaa56a, elf: 1, cape: 0x3b4654, lining: 0x4a5462, leafBrooch: 1, pauldron: 1 },
  orophin:       { skin: 0xecd2b4, body: 'elfgold', tabard: 0x2c3743, trim: 0xb8975c, legs: 0x2a2f36, boots: 0x4a3a2a, helm: 'none', hair: 0xb98a52, longHair: 1, elf: 1, cape: 0x3b4654, lining: 0x5e6656, leafBrooch: 1 },
  galadhrimRider: { skin: 0xecd2b4, body: 'elfgold', tabard: 0x2c3743, trim: 0xb8975c, legs: 0x2a2f36, boots: 0x4a3a2a, helm: 'galadhrim', hair: 0xd9bd7e, elf: 1, cape: 0x3b4654, lining: 0x4a5462 },
  lorien:        { skin: 0xecd2b4, body: 0x5d6448, tabard: 0x56604a, legs: 0x3d3c30, boots: 0x4a3a28, helm: 'none', hair: 0xdcc07e, longHair: 1, elf: 1, cape: 0x7c846e, lining: 0x5b6250, leafBrooch: 1, bracers: 1 },
  lorienCaptain: { skin: 0xecd2b4, body: 0x56604a, tabard: 0x4e5842, legs: 0x3a392e, boots: 0x4a3a28, helm: 'none', hair: 0xe2c78a, longHair: 1, elf: 1, cape: 0x7c846e, capeTrim: 0xc9cbb8, lining: 0x5b6250, leafBrooch: 1, bracers: 1, circlet: 1 },
  sentinel:      { skin: 0xe8cfae, body: 0x5c4a33, tabard: 0x3f5a2f, legs: 0x463827, boots: 0x4a3622, helm: 'none', hair: 0x8a4a2a, longHair: 1, elf: 1, cape: 0x4c5a35, lining: 0x6a5a3a, leafBrooch: 1, bracers: 1 },
  /* The Last Alliance: Númenóreans in tall silver helms and midnight blue, Noldor of Rivendell in gilded plate and wine red */
  numenor:       { skin: 0xd9a582, body: 'metal', tabard: 0x1b2030, trim: 0xb9bec4, legs: 0x23262e, boots: 0x2a2018, helm: 'numenor', helmMetal: 'silver', hair: 0x2c2018, pauldron: 1 },
  numenorCaptain: { skin: 0xd9a582, body: 'metal', tabard: 0x171b29, emblem: 0xf2f0ea, trim: 0xc4c8cc, legs: 0x1f222a, boots: 0x2a2018, helm: 'numenorCrest', helmMetal: 'silver', hair: 0x2c2018, cape: 0x171b29, capeTrim: 0xb0b5ba, lining: 0x2a3552, pauldron: 1 },
  elendil:       { skin: 0xd6a080, body: 'metal', tabard: 0x12151f, emblem: 0xf2f0ea, trim: 0xdcdfe2, legs: 0x1d2028, boots: 0x2a2018, helm: 'numenorCrest', helmMetal: 'silver', hair: 0x7a7068, beard: .12, cape: 0x141827, capeTrim: 0xdcdfe2, lining: 0x2c3e72, pauldron: 1, gilt: 1 },
  isildur:       { skin: 0xd9a582, body: 'metal', tabard: 0x2a1518, emblem: 0xf2f0ea, trim: 0xb9bec4, legs: 0x221d20, boots: 0x2a2018, helm: 'none', hair: 0x1e1610, longHair: 1, beard: .05, cape: 0x3a1a1c, capeTrim: 0xb0b5ba, lining: 0x22252b, pauldron: 1 },
  rivendell:     { skin: 0xecd2b4, body: 'elfgold', tabard: 0x5a1e2a, trim: 0xc9a24e, legs: 0x2a2230, boots: 0x4a3a2a, helm: 'rivendell', hair: 0x2a2018, elf: 1, cape: 0x4a1a26, lining: 0x7a3a3a },
  rivendellCaptain: { skin: 0xecd2b4, body: 'elfgold', tabard: 0x521a26, trim: 0xd6ad52, legs: 0x2a2230, boots: 0x4a3a2a, helm: 'rivendellCrest', hair: 0x2a2018, elf: 1, cape: 0x4a1a26, capeTrim: 0xd6ad52, lining: 0x7a3a3a, pauldron: 1 },
  gilgalad:      { skin: 0xf0d8bc, body: 'elfgold', tabard: 0x24396a, trim: 0xd6ad52, legs: 0x22283e, boots: 0x4a3a2a, helm: 'none', hair: 0x1a1410, longHair: 1, elf: 1, circlet: 'gold', cape: 0xece8de, capeTrim: 0xd6ad52, lining: 0x24396a, pauldron: 1 },
  elrond:        { skin: 0xecd2b4, body: 'elfgold', tabard: 0x4a2a4e, trim: 0xd6ad52, legs: 0x2a2230, boots: 0x4a3a2a, helm: 'none', hair: 0x1e1610, longHair: 1, elf: 1, circlet: 1, cape: 0x3a2240, capeTrim: 0xd6ad52, lining: 0x6a4a70, pauldron: 1 },
  erestor:       { skin: 0xecd2b4, body: 'elfgold', tabard: 0x3a2a24, trim: 0xb8975c, legs: 0x2a2620, boots: 0x4a3a2a, helm: 'none', hair: 0x2a1c12, longHair: 1, elf: 1, cape: 0x2e3a30, lining: 0x5a4a3a, leafBrooch: 1 },
  /* Rivendell and Lindon: Glorfindel in gold, Arwen and Lindir in robes, Círdan silver-bearded, knights in Rivendell plate */
  glorfindel:    { skin: 0xf0d8bc, body: 'elfgold', tabard: 0xe9e2cc, trim: 0xd6ad52, legs: 0x3a3226, boots: 0x4a3a2a, helm: 'none', hair: 0xf0d27a, longHair: 1, elf: 1, cape: 0xf1ede2, capeTrim: 0xd6ad52, lining: 0xc9a24e, pauldron: 1, gilt: 1 },
  arwen:         { skin: 0xf0dcc4, body: 0x3a2a4a, tabard: 0x3a2a4a, legs: 0x3a2a4a, boots: 0x2a2030, helm: 'none', hair: 0x17110c, longHair: 1, elf: 1, robe: 0x40305a, sash: 0x9a8ab0, gown: 1, circlet: 1, cape: 0x2a2038, lining: 0x7a6a92 },
  lindir:        { skin: 0xecd2b4, body: 0x6a3a2a, tabard: 0x6a3a2a, legs: 0x6a3a2a, boots: 0x3a2a1c, helm: 'none', hair: 0x3a2a1a, longHair: 1, elf: 1, robe: 0x7a4230, sash: 0xc9a24e, circlet: 1, cape: 0x4a2a20, lining: 0xc9a24e },
  cirdan:        { skin: 0xecd6bc, body: 0x9aa4ae, tabard: 0x9aa4ae, legs: 0x9aa4ae, boots: 0x5a5a60, helm: 'none', hair: 0xe6e4dc, longHair: 1, elf: 1, robe: 0xa2acb6, sash: 0x2e4a6a, beard: .14, circlet: 1, cape: 0x2e4a6a, capeTrim: 0xd8dce0, lining: 0xc9ccd2 },
  rivStormcaller: { skin: 0xecd2b4, body: 0x6a2a34, tabard: 0x6a2a34, legs: 0x6a2a34, boots: 0x4a3a2a, helm: 'none', hair: 0x2a2018, longHair: 1, elf: 1, robe: 0x6e2c36, sash: 0xc9a24e, circlet: 1, cape: 0x4a1a26, lining: 0xc9a24e },
  rivendellKnight: { skin: 0xecd2b4, body: 'elfgold', tabard: 0x5a1e2a, trim: 0xc9a24e, legs: 0x2a2230, boots: 0x4a3a2a, helm: 'rivendellCrest', hair: 0x2a2018, elf: 1, cape: 0x4a1a26, lining: 0x7a3a3a, pauldron: 1 },
  elf:           { skin: 0xead0b0, body: 0x4b5a3a, tabard: 0x63704a, legs: 0x3d3a2d, boots: 0x4a3a28, helm: 'none', hair: 0xe8d48e, longHair: 1, elf: 1 },
  dwarf:         { skin: 0xd09b78, body: 'metal', tabard: 0x5b3a26, legs: 0x3a2a1e, boots: 0x2c2016, helm: 'dwarf', hair: 0x7a3d1c, beard: .24, pauldron: 1 },
  hobbitRohan:   { skin: 0xe3b38f, body: 'metal', tabard: 0x2f5d32, legs: 0x5a4632, helm: 'rohan', hair: 0x6b4423, feet: 1 },
  hobbitGondor:  { skin: 0xe3b38f, body: 'metal', tabard: 0x16191e, emblem: 0xf2f0ea, legs: 0x2a2b2e, helm: 'gondor', hair: 0x8a5a2b, feet: 1 },
  bilbo:         { skin: 0xe6bc9c, body: 0x8a2e24, tabard: 0x8a2e24, legs: 0x6a5a40, boots: 0x3a2a1c, helm: 'none', hair: 0xd4d0c8, feet: 1, cape: 0x5a4a32, lining: 0x9a8a62 }
};

/* the white hand, as a little relief */
function handMark(sc = 1, col = 0xefe9dc) {
  const g = new THREE.Group(), m = M(col, { roughness: .7 }); g.scale.setScalar(sc);
  g.add(part(G3.box(.06, .055, .012), m, 0, 0, 0));
  [-.022, -.007, .008, .023].forEach((x, i) => g.add(part(G3.box(.012, [.045, .055, .052, .04][i], .012), m, x, .045 + [.0, .005, .004, -.002][i], 0)));
  g.add(part(G3.box(.012, .04, .012), m, -.042, .012, 0, 0, 0, .7));
  return g;
}
// the Hill Tribes: a torn dark hide with a horned skull in bone white (they fight long before the White Hand)
BANNERS.hillTribes = (x, w, h) => {
  x.fillStyle = '#4a3424'; x.fillRect(0, 0, w, h); x.fillStyle = '#3a281b'; for (let i = 0; i < 9; i++) x.fillRect((i * 37) % w, (i * 53) % h, 22, 9);
  x.strokeStyle = '#d8ccb0'; x.lineWidth = 9; x.lineCap = 'round';
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(w / 2 + s * 16, h * .4); x.quadraticCurveTo(w / 2 + s * 52, h * .4, w / 2 + s * 46, h * .2); x.stroke(); }
  x.fillStyle = '#d8ccb0'; x.beginPath(); x.moveTo(w / 2 - 22, h * .36); x.lineTo(w / 2 + 22, h * .36); x.lineTo(w / 2 + 11, h * .68); x.lineTo(w / 2 - 11, h * .68); x.fill();
  x.fillStyle = '#1c130c'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(w / 2 + s * 10, h * .45, 5, 7, 0, 0, 7); x.fill(); }
};
const BTEX = {};
function bannerTex(kind) {
  if (BTEX[kind]) return BTEX[kind];
  const c = document.createElement('canvas'); c.width = 128; c.height = 192; const x = c.getContext('2d');
  if (BANNERS[kind]) { BANNERS[kind](x, 128, 192); const bt = new THREE.CanvasTexture(c); bt.encoding = THREE.sRGBEncoding; BTEX[kind] = bt; return bt; }
  const field = { rivendell: '#5a1e2a', lorien: '#26364a', dolamroth: '#2b4f8a', gondor: '#15181d', rohan: '#2f5d32', uruk: '#18151300', orc: '#5a1f17', moria: '#231c18', dunland: '#6a2a1e' }[kind] || '#333';
  x.fillStyle = kind === 'uruk' ? '#191614' : field; x.fillRect(0, 0, 128, 192);
  x.strokeStyle = kind === 'rohan' || kind === 'lorien' ? '#d8b04a' : '#cfc7b2'; x.lineWidth = 4; x.strokeRect(6, 6, 116, 180);
  if (kind === 'rivendell') { // a golden eight-pointed star of the Noldor with long rays, beneath a crescent
    x.strokeStyle = '#d6ad52'; x.lineWidth = 2; x.strokeRect(12, 12, 104, 168);
    x.fillStyle = '#d6ad52'; star(x, 64, 92, 40, 8, .22); x.fillStyle = '#5a1e2a'; x.beginPath(); x.arc(64, 92, 9, 0, 7); x.fill(); x.fillStyle = '#efe6cc'; x.beginPath(); x.arc(64, 92, 5, 0, 7); x.fill();
    x.fillStyle = '#efe6cc'; x.beginPath(); x.arc(64, 34, 12, 0, Math.PI); x.arc(64, 30, 10, Math.PI, 0, true); x.fill();
    const rt = new THREE.CanvasTexture(c); rt.encoding = THREE.sRGBEncoding; BTEX[kind] = rt; return rt;
  }
  if (kind === 'lorien') { // a golden mallorn leaf beneath a white star
    x.fillStyle = '#d4b867'; x.beginPath(); x.moveTo(64, 50); x.quadraticCurveTo(100, 96, 64, 150); x.quadraticCurveTo(28, 96, 64, 50); x.fill();
    x.strokeStyle = '#26364a'; x.lineWidth = 3; x.beginPath(); x.moveTo(64, 56); x.lineTo(64, 146); x.stroke(); for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(64, 80 + i * 16); x.lineTo(80, 70 + i * 16); x.moveTo(64, 80 + i * 16); x.lineTo(48, 70 + i * 16); x.stroke(); }
    x.fillStyle = '#f2f0ea'; star(x, 64, 30, 11, 4); const lt = new THREE.CanvasTexture(c); lt.encoding = THREE.sRGBEncoding; BTEX[kind] = lt; return lt;
  }
  x.fillStyle = x.strokeStyle = { dolamroth: '#f2f0ea', gondor: '#f2f0ea', rohan: '#e0b84e', uruk: '#efe9dc', orc: '#1a1210', dunland: '#e8d9b8' }[kind] || '#fff';
  if (kind === 'dolamroth') { // a white ship with a swan's prow
    x.beginPath(); x.moveTo(30, 120); x.lineTo(100, 120); x.quadraticCurveTo(96, 140, 76, 146); x.lineTo(44, 146); x.quadraticCurveTo(30, 140, 30, 120); x.fill();
    x.lineWidth = 6; x.beginPath(); x.moveTo(100, 120); x.quadraticCurveTo(112, 92, 96, 82); x.stroke(); x.beginPath(); x.arc(94, 80, 6, 0, 7); x.fill();
    x.fillRect(62, 52, 5, 68); x.beginPath(); x.moveTo(68, 56); x.lineTo(92, 100); x.lineTo(68, 104); x.fill();
  } else if (kind === 'gondor') { // a white tree with stars
    x.lineWidth = 6; x.beginPath(); x.moveTo(64, 160); x.lineTo(64, 60); x.stroke();
    x.lineWidth = 3; for (const [a, b, l] of [[64, 70, -1], [64, 70, 1], [64, 92, -1], [64, 92, 1], [64, 114, -1], [64, 114, 1]]) { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + l * 20, b - 6, a + l * 34, b - 26); x.stroke(); }
    for (const [a, b] of [[64, 36], [40, 44], [88, 44]]) { x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 9, t = i / 10 * Math.PI * 2; x.lineTo(a + Math.sin(t) * r, b - Math.cos(t) * r); } x.fill(); }
    x.beginPath(); x.moveTo(40, 166); x.quadraticCurveTo(64, 150, 88, 166); x.stroke();
  } else if (kind === 'rohan') { // a running horse head shape and sun
    x.beginPath(); x.arc(64, 70, 26, 0, 7); x.fill();
    x.fillStyle = '#2f5d32'; x.beginPath(); x.moveTo(44, 120); x.lineTo(64, 60); x.lineTo(84, 66); x.lineTo(70, 82); x.lineTo(80, 128); x.closePath(); x.fill();
    x.fillStyle = '#e0b84e'; for (let i = 0; i < 5; i++) x.fillRect(30 + i * 16, 150, 10, 18);
  } else if (kind === 'uruk' || kind === 'dunland') { // an open hand
    x.beginPath(); x.ellipse(64, 110, 26, 28, 0, 0, 7); x.fill();
    [[38, 70, 9, 34], [54, 56, 9, 42], [70, 56, 9, 42], [86, 66, 9, 36]].forEach(([a, b, w, h]) => { x.beginPath(); x.ellipse(a + w / 2, b + h / 2 + 8, w / 2 + 1, h / 2, 0, 0, 7); x.fill(); });
    x.beginPath(); x.ellipse(32, 112, 8, 20, -.7, 0, 7); x.fill();
  } else { // an orc eye
    x.beginPath(); x.ellipse(64, 96, 40, 20, 0, 0, 7); x.fill(); x.fillStyle = '#c23a1a'; x.beginPath(); x.ellipse(64, 96, 8, 18, 0, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; BTEX[kind] = t; return t;
}

/* ---------- painted heraldry ---------- */
function star(x, cx, cy, r, n = 4, inner = .32) {
  x.beginPath(); for (let i = 0; i < n * 2; i++) { const rr = i % 2 ? r * inner : r, t = i / (n * 2) * Math.PI * 2 - Math.PI / 2; x.lineTo(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr); } x.closePath(); x.fill();
}
/* the White Tree: trunk, three tiers of branches, a few roots, stars above */
function whiteTree(x, cx, top, bot, w, col, stars = 'arc') {
  x.save(); x.strokeStyle = x.fillStyle = col; x.lineCap = 'round'; x.lineJoin = 'round';
  const h = bot - top, ty = top + h * .26;
  x.lineWidth = w * .055; x.beginPath(); x.moveTo(cx, bot - h * .04); x.lineTo(cx, ty); x.stroke();
  const tiers = [[.3, .46, .2], [.46, .4, .17], [.6, .32, .14], [.72, .22, .1]];
  for (const [fy, spread, rise] of tiers) {
    const y = top + h * fy;
    for (const s of [-1, 1]) {
      x.lineWidth = w * .032; x.beginPath(); x.moveTo(cx, y); x.quadraticCurveTo(cx + s * w * spread * .45, y - h * .02, cx + s * w * spread, y - h * rise); x.stroke();
      x.lineWidth = w * .018; x.beginPath(); x.moveTo(cx + s * w * spread * .55, y - h * rise * .35); x.quadraticCurveTo(cx + s * w * spread * .7, y - h * rise * .9, cx + s * w * spread * .62, y - h * (rise + .07)); x.stroke();
    }
  }
  x.lineWidth = w * .03; x.beginPath(); x.moveTo(cx, ty + h * .02); x.lineTo(cx, top + h * .12); x.stroke();
  for (const s of [-1, 1]) { x.lineWidth = w * .028; x.beginPath(); x.moveTo(cx, bot - h * .1); x.quadraticCurveTo(cx + s * w * .12, bot - h * .03, cx + s * w * .28, bot); x.stroke(); }
  if (stars === 'arc') { star(x, cx, top + h * .02, w * .07); for (const [dx, dy] of [[-.2, .06], [.2, .06], [-.34, .16], [.34, .16]]) star(x, cx + dx * w, top + dy * h, w * .045); }
  else if (stars === 'three') { star(x, cx, top + h * .03, w * .085); for (const s of [-1, 1]) star(x, cx + s * w * .26, top + h * .1, w * .05); }
  x.restore();
}
function whiteHand(x, cx, cy, s, col) {
  x.save(); x.fillStyle = col;
  x.beginPath(); x.ellipse(cx, cy + s * .2, s * .42, s * .46, 0, 0, 7); x.fill();
  [[-.3, -.42, .13, .4], [-.1, -.6, .13, .5], [.11, -.58, .13, .48], [.31, -.4, .12, .38]].forEach(([dx, dy, rw, rh]) => { x.beginPath(); x.ellipse(cx + dx * s, cy + dy * s, rw * s, rh * s, dx * .25, 0, 7); x.fill(); });
  x.beginPath(); x.ellipse(cx - s * .5, cy + s * .22, s * .12, s * .32, -.8, 0, 7); x.fill();
  x.restore();
}
function grime(x, w, h, n = 60, a = .12) { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(0,0,0,${rnd() * a})`; x.beginPath(); x.arc(rnd() * w, rnd() * h, 1 + rnd() * 5, 0, 7); x.fill(); } for (let i = 0; i < n / 2; i++) { x.strokeStyle = `rgba(255,255,255,${rnd() * a * .7})`; x.lineWidth = 1; const px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - .5) * 20, py + (rnd() - .5) * 8); x.stroke(); } }
const hex = c => '#' + c.toString(16).padStart(6, '0');
/* shield faces */
function shieldTex(kind) {
  return ctex('shield-' + kind, 256, 320, (x, w, h) => {
    if (kind === 'rivendell') { x.fillStyle = '#5a1e2a'; x.fillRect(0, 0, w, h); x.fillStyle = '#d6ad52'; star(x, w / 2, h / 2, 92, 8, .2); x.fillStyle = '#5a1e2a'; x.beginPath(); x.arc(w / 2, h / 2, 20, 0, 7); x.fill(); x.fillStyle = '#e9dfc2'; x.beginPath(); x.arc(w / 2, h / 2, 11, 0, 7); x.fill(); grime(x, w, h, 40, .08); return; }
    if (kind === 'lorien') { x.fillStyle = '#2b3846'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c9b07a'; x.fillStyle = '#c9b07a'; x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2, h * .18); x.quadraticCurveTo(w * .72, h * .5, w / 2, h * .82); x.quadraticCurveTo(w * .28, h * .5, w / 2, h * .18); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(w / 2, h * .2); x.lineTo(w / 2, h * .8); x.stroke(); for (let i = 1; i < 5; i++) { const y = h * (.25 + i * .1); x.beginPath(); x.moveTo(w / 2, y); x.lineTo(w / 2 + 26 - i * 3, y - 18); x.moveTo(w / 2, y); x.lineTo(w / 2 - 26 + i * 3, y - 18); x.stroke(); } grime(x, w, h, 40, .08); return; }
    const f = { gondor: '#17191d', dolamroth: '#2b4f8a', uruk: '#1b1816', rohan: '#2f5d32', orc: '#4a3a2c', moria: '#2c2724', blackshield: '#100f0e', plain: '#6a5236', round: '#7a2e22', light: '#7a6444' }[kind] || '#333';
    x.fillStyle = f; x.fillRect(0, 0, w, h);
    if (kind === 'plain' || kind === 'light' || kind === 'round') { for (let i = 0; i < 6; i++) { x.fillStyle = `rgba(0,0,0,${.1 + rnd() * .12})`; x.fillRect(i * w / 6, 0, 2, h); x.fillStyle = `rgba(255,220,170,${rnd() * .07})`; x.fillRect(i * w / 6 + 3, 0, w / 6 - 6, h); } }
    if (kind === 'gondor') whiteTree(x, w / 2, h * .16, h * .82, w * .62, '#e8e4d8');
    else if (kind === 'dolamroth') {
      x.fillStyle = '#f0ede4'; x.beginPath(); x.moveTo(60, 190); x.lineTo(196, 190); x.quadraticCurveTo(190, 226, 150, 236); x.lineTo(96, 236); x.quadraticCurveTo(64, 226, 60, 190); x.fill();
      x.lineWidth = 10; x.strokeStyle = '#f0ede4'; x.beginPath(); x.moveTo(196, 190); x.quadraticCurveTo(222, 140, 190, 120); x.stroke(); x.beginPath(); x.arc(186, 116, 10, 0, 7); x.fill();
      x.fillRect(124, 78, 8, 112); x.beginPath(); x.moveTo(134, 84); x.lineTo(180, 168); x.lineTo(134, 172); x.fill();
      star(x, 128, 50, 14, 4);
    } else if (kind === 'uruk') { whiteHand(x, w / 2, h * .46, w * .36, '#ece6d8'); x.fillStyle = 'rgba(120,20,10,.25)'; whiteHand(x, w / 2 + 6, h * .46 + 8, w * .36, 'rgba(110,20,10,.2)'); whiteHand(x, w / 2, h * .46, w * .36, '#ece6d8'); }
    else if (kind === 'rohan') {
      x.fillStyle = '#d9b04a'; x.beginPath(); x.arc(w / 2, h / 2, 34, 0, 7); x.fill();
      for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2; x.beginPath(); x.moveTo(w / 2 + Math.cos(t) * 40, h / 2 + Math.sin(t) * 40); x.lineTo(w / 2 + Math.cos(t + .1) * 100, h / 2 + Math.sin(t + .1) * 100); x.lineTo(w / 2 + Math.cos(t - .1) * 100, h / 2 + Math.sin(t - .1) * 100); x.fill(); }
      x.fillStyle = '#2f5d32'; x.beginPath(); x.moveTo(w / 2 - 14, h / 2 + 22); x.lineTo(w / 2 - 2, h / 2 - 26); x.lineTo(w / 2 + 20, h / 2 - 18); x.lineTo(w / 2 + 6, h / 2 - 6); x.lineTo(w / 2 + 14, h / 2 + 24); x.closePath(); x.fill();
    } else if (kind === 'moria') { x.strokeStyle = '#7a2a18'; x.lineWidth = 9; x.beginPath(); for (let i = 0; i <= 9; i++) { const a = i / 9 * Math.PI * 2, rr = i % 2 ? 58 : 82; x.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); } x.stroke(); x.fillStyle = '#5a2214'; x.beginPath(); x.arc(w / 2, h / 2, 22, 0, 7); x.fill();
    } else if (kind === 'blackshield') { x.strokeStyle = 'rgba(90,84,76,.55)'; x.lineWidth = 3; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(w / 2, h / 2, 40 + i * 28, 0, 7); x.stroke(); }
    } else if (kind === 'orc') { x.fillStyle = '#1a1210'; x.beginPath(); x.ellipse(w / 2, h / 2, 70, 34, 0, 0, 7); x.fill(); x.fillStyle = '#b5321a'; x.beginPath(); x.ellipse(w / 2, h / 2, 14, 30, 0, 0, 7); x.fill(); }
    else if (kind === 'round') { x.strokeStyle = '#d9c9a0'; x.lineWidth = 10; x.beginPath(); x.arc(w / 2, h / 2, 70, 0, 7); x.stroke(); }
    grime(x, w, h, 70, kind === 'gondor' || kind === 'dolamroth' ? .1 : .2);
  });
}
/* a long tabard with its device near the top and a border */
function tabardTex(base, emblem, trim, device) {
  return ctex(`tab-${base}-${emblem}-${trim}-${device}`, 128, 320, (x, w, h) => {
    x.fillStyle = hex(base); x.fillRect(0, 0, w, h);
    x.globalAlpha = .9; x.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < h; i += 3) x.fillRect(0, i, w, 1); x.globalAlpha = 1;
    if (trim != null) { x.strokeStyle = hex(trim); x.lineWidth = 5; x.strokeRect(7, -10, w - 14, h - 2); x.lineWidth = 1.5; x.strokeRect(14, -10, w - 28, h - 16); }
    if (device === 'tree') whiteTree(x, w / 2, 26, 170, w * .78, hex(emblem), 'three');
    else if (device === 'hand') whiteHand(x, w / 2, 90, 40, hex(emblem));
    else if (device === 'ship') { x.fillStyle = hex(emblem); x.beginPath(); x.moveTo(30, 110); x.lineTo(98, 110); x.quadraticCurveTo(92, 128, 70, 132); x.lineTo(50, 132); x.quadraticCurveTo(34, 126, 30, 110); x.fill(); x.fillRect(62, 50, 5, 60); }
    else if (device === 'horse') { x.fillStyle = hex(emblem); x.beginPath(); x.moveTo(44, 130); x.lineTo(62, 56); x.lineTo(84, 64); x.lineTo(70, 82); x.lineTo(82, 132); x.closePath(); x.fill(); }
    if (trim != null && device === 'tree') { x.fillStyle = hex(trim); for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(w / 2 - 16 + i * 16, h - 30); x.quadraticCurveTo(w / 2 - 10 + i * 16, h - 44, w / 2 - 4 + i * 16, h - 30); x.fill(); } }
  });
}
/* cloak: plain cloth with an optional embroidered hem */
function cloakTex(base, trim) {
  return ctex(`cloak-${base}-${trim}`, 128, 128, (x, w, h) => {
    x.fillStyle = hex(base); x.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(0,0,0,${rnd() * .12})`; x.fillRect(rnd() * w, rnd() * h, 3, 1); }
    for (let i = 0; i < w; i += 6) { x.fillStyle = 'rgba(255,255,255,.03)'; x.fillRect(i, 0, 2, h); }
    if (trim != null) { x.fillStyle = hex(trim); x.fillRect(0, 2, w, 3); x.fillRect(0, 12, w, 1.5); for (let i = 0; i < w; i += 16) { x.beginPath(); x.ellipse(i + 8, 8, 4, 2, .5, 0, 7); x.fill(); } }
  });
}
/* an armoured surcoat skirt: cloth with a grey band at the hem */
function skirtTex(base, band) {
  return ctex(`skirt-${base}-${band}`, 64, 64, (x, w, h) => {
    x.fillStyle = hex(base); x.fillRect(0, 0, w, h);
    for (let i = 0; i < h; i += 3) { x.fillStyle = 'rgba(255,255,255,.035)'; x.fillRect(0, i, w, 1); }
    if (band != null) { x.fillStyle = hex(band); x.fillRect(0, h - 9, w, 5); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, h - 4, w, 1); }
  });
}
const TEXM = (tex, o = {}) => M(0xffffff, Object.assign({ map: tex, roughness: .9 }, o));

let CAPE_OUT = THREE.BackSide, CAPE_IN = THREE.FrontSide;

/* ---------- people ---------- */
const put = (p, m) => (p.add(m), m);
function pauldron(up, s, mat, big, spiky) {
  const n = big ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const r = (big ? .105 : .092) - i * .012;
    const p = part(G3.sph(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat, s * (.19 + i * .016), .37 - i * .052, 0, 0, 0, -s * (.42 + i * .18));
    p.scale.set(1, .62, 1.12); up.add(p);
  }
  up.add(part(G3.sph(.011, 6, 5), mat === GOLD() ? GOLD() : SILVER(), s * .24, .41, .055));
  if (spiky) for (let i = 0; i < 3; i++) up.add(part(G3.cone(.016, .08, 4), mat, s * (.2 + i * .02), .43 - i * .02, -.04 + i * .04, 0, 0, -s * .6));
}
function humanoid(st, o = {}) {
  const g = new THREE.Group();
  const skin = M(st.skin, { roughness: .62 }), legs = CLOTH(st.legs), boots = M(st.boots || 0x2a2018, { map: leatherTex(), roughness: .7 });
  const gilded = st.body === 'elfgold', plate = st.body === 'metal' || gilded, dark = st.body === 'dark', orc = !!st.orc;
  const bodyM = gilded ? ELVGOLD() : plate ? METAL() : dark ? DARKMETAL() : st.body === 'skin' ? skin : CLOTH(st.body);
  const armourM = dark ? DARKMETAL() : gilded ? ELVGOLD() : METAL();
  const tabM = CLOTH(st.tabard);
  const sc = o.scale || 1, wide = o.wide || 1;
  g.scale.set(sc * wide, sc, sc * wide);
  const seated = o.seated;
  const to = new THREE.Group(); g.add(to);
  if (st.robe) {
    const pts = st.gown ? [[0, 0], [.32, 0], [.3, .04], [.25, .2], [.19, .45], [.15, .7], [.18, .82], [.12, .9], [0, .92]] : [[0, 0], [.28, 0], [.27, .04], [.24, .2], [.2, .45], [.17, .7], [.2, .82], [.13, .9], [0, .92]];
    if (st.gown) { const tr = part(G3.sph(.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), CLOTH(st.robe), 0, 0, -.14); tr.scale.set(.85, .12, 1.1); to.add(tr); }
    to.add(part(G3.lathe(pts, 22), CLOTH(st.robe), 0, 0, 0));
    if (!st.gown) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; to.add(part(G3.box(.012, .55, .03), CLOTH(st.robe), Math.sin(a) * .235, .26, Math.cos(a) * .235, 0, a, 0)); }
    if (st.gown) { // soft folds and a silver girdle with a long end
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + .3; to.add(limb([Math.sin(a) * .16, .62, Math.cos(a) * .16], [Math.sin(a) * .29, .03, Math.cos(a) * .29], .018, CLOTH(st.robe))); }
      to.add(part(G3.tor(.158, .012), SILVER(), 0, .62, 0, Math.PI / 2));
      to.add(limb([.02, .61, .16], [.03, .2, .22], .008, SILVER()));
    } else {
    to.add(part(G3.tor(.172, .022), CLOTH(st.sash || 0x8a8070), 0, .55, 0, Math.PI / 2));
    to.add(limb([.06, .55, .17], [.09, .34, .2], .014, CLOTH(st.sash || 0x8a8070)));
    }
  } else {
    for (const s of [-1, 1]) {
      if (seated) {
        to.add(limb([s * .1, .46, 0], [s * .21, .32, .2], .07, legs));
        to.add(limb([s * .21, .32, .2], [s * .23, .08, .17], .064, boots, .06));
        put(to, part(G3.sph(.07, 10, 8), boots, s * .23, .05, .23)).scale.set(1, .6, 1.4);
        if (plate) to.add(part(G3.sph(.05, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), armourM, s * .21, .33, .23, -.9));
      } else {
        to.add(limb([s * .088, .47, 0], [s * .094, .28, .012], .07, legs));
        to.add(limb([s * .094, .28, .012], [s * .097, .15, 0], .062, legs));
        // boots: shaft, rounded toe, sole, cuff and straps
        to.add(part(G3.cyl(.07, .078, .19, 14), boots, s * .097, .1, 0));
        const toe = part(G3.sph(.072, 12, 8), boots, s * .097, .035, .06); toe.scale.set(1, .55, 1.45); to.add(toe);
        to.add(part(G3.box(.14, .018, .23), DLEATHER(), s * .097, .009, .035));
        to.add(part(G3.tor(.076, .012), st.bootFur ? M(st.fur || 0x8a7458, { roughness: 1, flatShading: true }) : DLEATHER(), s * .097, .195, 0, Math.PI / 2));
        if (!st.feet) for (const y of [.07, .14]) { to.add(part(G3.tor(.079, .008), DLEATHER(), s * .097, y, 0, Math.PI / 2)); to.add(part(G3.box(.022, .02, .012), SILVER(), s * .097 + s * .06, y, .045, 0, s * .8, 0)); }
        if (st.feet) to.add(part(G3.sph(.065, 10, 8), skin, s * .097, .03, .06));
        if (plate) {
          to.add(part(G3.cyl(.082, .085, .16, 12, true, -Math.PI * .45, Math.PI * .9), armourM, s * .097, .2, 0));
          const knee = part(G3.sph(.056, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), armourM, s * .094, .285, .035, Math.PI / 2 - .2); knee.scale.set(1, 1, .7); to.add(knee);
          to.add(part(G3.box(.07, .045, .012), armourM, s * .094, .32, .068, -.3));
        }
      }
    }
    // hips: mail skirt for the armoured, then the surcoat in split panels
    if (plate || st.mail) to.add(part(G3.cyl(.17, .215, .2, 18, true), MAIL(), 0, .37, 0));
    const longCoat = /^(king|citadel|gondorCaptain|dolAmrothLord|twin)$/.test(o.styleName || '');
    const sk = TEXM(skirtTex(st.tabard, plate ? (st.trim != null ? st.trim : 0x8e9399) : null), { side: THREE.DoubleSide });
    const hemY = longCoat ? .18 : plate ? .25 : .27;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      const top = .5, L = top - hemY;
      const pnl = part(G3.cyl(.18, .235 + (longCoat ? .02 : 0), L, 6, true, a - Math.PI / 4 + .06, Math.PI / 2 - .12), sk, 0, top - L / 2, 0);
      to.add(pnl);
    }
    if (st.strips) for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; to.add(part(G3.box(.075, .2, .014), DLEATHER(), Math.sin(a) * .215, .33, Math.cos(a) * .215, (Math.cos(a) > 0 ? -.12 : .12), a, 0)); if (i % 2 === 0) to.add(part(G3.sph(.009, 5, 4), DARKMETAL(), Math.sin(a) * .226, .41, Math.cos(a) * .226)); }
    if (st.rags) for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + .3; to.add(part(G3.box(.08, .2 + (i % 3) * .05, .015), CLOTH(st.rags), Math.sin(a) * .21, .27, Math.cos(a) * .21, 0, a, (i % 2 ? .08 : -.06))); }
    if (st.furCollar) for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .78; to.add(part(G3.box(.13, .22, .02), M(st.fur, { roughness: 1, flatShading: true }), Math.sin(a) * .22, .32, Math.cos(a) * .22, -.08, a, 0)); }
  }
  const up = new THREE.Group(); up.position.y = st.robe ? .4 : .5; up.rotation.x = st.hunch || 0; to.add(up);
  if (!st.robe) {
    // torso: a turned shape, broad at the chest
    const tpts = [[0, -.03], [.15, -.03], [.152, .05], [.168, .15], [.19, .25], [.188, .31], [.15, .365], [.07, .395], [0, .4]];
    const chest = part(G3.lathe(tpts, 22), bodyM, 0, 0, 0); chest.scale.set(1.08, 1, .8); up.add(chest);
    if (plate) {
      // breastplate ridge, plackart, faulds and gorget
      up.add(part(G3.box(.014, .2, .02), armourM, 0, .2, .148, -.12));
      const plk = part(G3.sph(.17, 18, 10, 0, Math.PI * 2, Math.PI * .55, Math.PI * .3), armourM, 0, .2, .0); plk.scale.set(1.08, 1, .82); up.add(plk);
      for (let i = 0; i < 2; i++) up.add(part(G3.cyl(.162 + i * .012, .17 + i * .012, .05, 18, true, -Math.PI * .4, Math.PI * .8), armourM, 0, -.02 - i * .045, 0));
      up.add(part(G3.cyl(.075, .115, .07, 14), armourM, 0, .385, 0));
      up.add(part(G3.cyl(.062, .07, .05, 12), CLOTH(st.tabard), 0, .44, 0));
      for (const s of [-1, 1]) up.add(part(G3.sph(.008, 6, 5), gilded ? ELVGOLD() : SILVER(), s * .1, .29, .13));
      if (gilded) for (let r = 0; r < 3; r++) for (let i = -2; i <= 2; i++) { const sc = part(G3.sph(.034, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), armourM, i * .052 + (r % 2) * .026, .26 - r * .06, .14 - Math.abs(i) * .012, Math.PI / 2 - .25); sc.scale.set(1, 1.4, .35); up.add(sc); }
    } else if (dark) {
      for (let i = 0; i < 3; i++) up.add(part(G3.cyl(.158 + i * .004, .162 + i * .004, .06, 14, true, -Math.PI * .35, Math.PI * .7), DARKMETAL(), 0, .06 + i * .07, 0));
      up.add(part(G3.cyl(.08, .11, .06, 12), DARKMETAL(), 0, .38, 0));
    } else {
      up.add(part(G3.tor(.085, .018), bodyM, 0, .39, 0, Math.PI / 2));
    }
    // a long tabard over the armour for lords and the Citadel
    if (st.emblem && /^(king|citadel|gondorCaptain|dolAmrothLord|dolAmrothCaptain)$/.test(o.styleName || '')) {
      const tt = TEXM(tabardTex(st.tabard, st.emblemCol || st.emblem, st.trim != null ? st.trim : null, /dolAmroth/.test(o.styleName) ? 'ship' : 'tree'));
      up.add(part(G3.box(.2, .7, .008), CLOTH(st.tabard), 0, .02, .158, -.05));
      up.add(part(new THREE.PlaneGeometry(.2, .7), tt, 0, .02, .163, -.05));
      const tip = new THREE.Shape(); tip.moveTo(-.1, 0); tip.lineTo(.1, 0); tip.lineTo(0, -.08); tip.closePath();
      up.add(part(slab(tip, .008, 0), CLOTH(st.tabard), 0, -.33, .175, -.05));
    } else if (st.emblem && !plate) {
      up.add(part(G3.box(.24, .26, .012), tabM, 0, .18, .14));
      up.add(part(new THREE.PlaneGeometry(.24, .26), TEXM(tabardTex(st.tabard, st.emblem, null, 'tree')), 0, .18, .1465));
    }
    if (st.mark) up.add(part(G3.box(.05, .07, .01), M(0xe8e3d6), -.06, .22, .148));
    // belt, buckle and pouch
    up.add(part(G3.tor(.158, .02), LEATHER(), 0, .02, 0, Math.PI / 2));
    up.add(part(G3.box(.05, .045, .015), st.gilt ? GOLD() : M(0xb8a06a, { metalness: .8, roughness: .35 }), 0, .02, .17));
    up.add(part(G3.box(.06, .07, .045), LEATHER(), .12, -.03, .12, 0, -.5, 0));
    if (st.straps) { for (const sg of [-1, 1]) up.add(part(G3.box(.035, .42, .012), LEATHER(), 0, .2, .145 + .002 * sg, 0, 0, sg * .62)); up.add(part(G3.cyl(.025, .025, .012, 8), METAL(), 0, .2, .156, Math.PI / 2)); }
    if (st.plates) for (const sg of [-1, 1]) { up.add(part(G3.box(.12, .16, .03), DARKMETAL(), sg * .07, .23, .145, -.08, 0, 0)); up.add(part(G3.sph(.009, 6, 5), DARKMETAL(), sg * .1, .3, .162)); }
    if (st.fur && !st.furCollar) up.add(part(G3.cyl(.22, .27, .1, 12), M(st.fur, { roughness: 1, flatShading: true }), 0, .36, 0));
    if (st.furCollar) {
      const fm = M(st.fur, { roughness: 1, flatShading: true });
      up.add(part(G3.cyl(.2, .29, .14, 10), fm, 0, .37, -.01));
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; up.add(part(G3.cone(.045, .15, 4), fm, Math.sin(a) * .26, .3, Math.cos(a) * .25, Math.cos(a) * .6 + Math.PI, 0, -Math.sin(a) * .6)); }
    }
    if (st.torc) up.add(part(G3.tor(.08, .014), GOLD(), 0, .43, .02, Math.PI / 2 - .25));
  } else {
    up.add(part(G3.cap(.13, .14, 8), CLOTH(st.robe), 0, .32, 0));
    for (const s of [-1, 1]) up.add(part(G3.sph(.09, 10, 8), CLOTH(st.robe), s * .16, .37, 0));
  }
  const hy = st.robe ? .62 : .5;
  // shoulders
  if (!st.robe && (plate || st.pauldron)) for (const s of [-1, 1]) pauldron(up, s, dark ? DARKMETAL() : st.gilt ? METAL() : armourM, plate && st.pauldron, dark && orc);
  else if (st.spad) pauldron(up, -1, DARKMETAL(), false, true);
  // arms: mail or sleeve above, vambrace or bare skin below, gauntlet or hand
  const upperM = st.robe ? CLOTH(st.robe) : plate ? MAIL() : st.bareArms ? (st.sleeve ? CLOTH(st.sleeve) : skin) : orc ? skin : bodyM;
  const foreM = st.robe ? CLOTH(st.robe) : plate ? armourM : st.bareArms ? skin : upperM;
  const handM = st.robe || st.bareArms || orc ? skin : plate ? armourM : LEATHER();
  const arms = [[[.18, .34, 0], [.26, .17, .09], [.27, .06, .23], [.27, .04, .27]], [[-.18, .34, 0], [-.25, .19, .08], [-.2, .11, .21], [-.19, .09, .25]]];
  for (const [sh, el, wr, hd] of arms) {
    up.add(limb(sh, el, .058, upperM));
    up.add(limb(el, wr, .052, foreM));
    if (plate) { up.add(part(G3.sph(.05, 10, 8), armourM, ...el)); up.add(limb(el.map((v, i) => v + (wr[i] - v) * .2), wr, .056, armourM, .062)); }
    if (st.robe) { const cuff = limb(el.map((v, i) => v + (wr[i] - v) * .55), wr.map((v, i) => v + (wr[i] - el[i]) * .1), .075, CLOTH(st.robe), .045); up.add(cuff); }
    const fist = part(G3.sph(.046, 12, 10), handM, ...hd); fist.scale.set(.95, 1.05, 1.15); up.add(fist);
    up.add(part(G3.cap(.016, .03, 4), handM, hd[0] + (hd[0] > 0 ? -.03 : .03), hd[1] + .02, hd[2] + .02, .6, 0, 0));
    if (plate) { const cuff = part(G3.cyl(.05, .062, .05, 12), armourM, hd[0], hd[1] + .02, hd[2] - .045, Math.PI / 2 - .5); up.add(cuff); for (let k = 0; k < 2; k++) up.add(part(G3.tor(.046, .006, Math.PI), armourM, hd[0], hd[1] + .01 - k * .02, hd[2] + .02, 0, Math.PI / 2, 0)); }
    if (!plate && !st.robe && (st.bareArms || orc || st.bracers)) {
      const vm = st.ironArms ? DARKMETAL() : st.woad && st.bareArms ? M(st.woad) : LEATHER();
      up.add(limb(el.map((v, i) => v + (wr[i] - v) * .3), wr, .057, vm, .062));
      if (st.ironArms) for (const t of [.45, .8]) up.add(part(G3.sph(.008, 5, 4), DARKMETAL(), el[0] + (wr[0] - el[0]) * t + (el[0] > 0 ? .055 : -.055), el[1] + (wr[1] - el[1]) * t, el[2] + (wr[2] - el[2]) * t));
    }
  }
  // head
  const head = new THREE.Group(); head.position.set(0, hy + .01, (st.hunch || 0) > .2 ? .05 : 0); head.scale.setScalar(orc ? 1.08 : 1.14); up.add(head);
  head.add(part(G3.cyl(.05, .058, .08, 10), skin, 0, -.07, 0));
  const skull = part(G3.sph(.105, 18, 14), skin, 0, .04, 0); skull.scale.set(.9, 1.06, 1); head.add(skull);
  const jaw = part(G3.sph(orc ? .095 : .082, 14, 10), skin, 0, -.02, .03); jaw.scale.set(orc ? 1.1 : 1, .72, .95); head.add(jaw);
  head.add(part(G3.box(.12, .024, .034), skin, 0, .07, .087));
  // nose: a wedge from the brow, with nostrils
  const nose = new THREE.Shape(); nose.moveTo(0, .05); nose.lineTo(.03, -.012); nose.quadraticCurveTo(.012, -.024, 0, -.02); nose.closePath();
  const ng = part(slab(nose, orc ? .05 : .03, .006), skin, 0, .028, .1, 0, -Math.PI / 2, 0); head.add(ng);
  const shade = M(st.skin, { roughness: .7, color: new THREE.Color(st.skin).multiplyScalar(.84).getHex() });
  for (const s of [-1, 1]) {
    const ck = part(G3.sph(.03, 10, 8), skin, s * .052, .01, .078); ck.scale.set(1, .8, .7); head.add(ck);
    head.add(part(G3.sph(.0135, 10, 8), shade, s * .038, .051, .09));
    if (orc) head.add(part(G3.sph(.012, 8, 6), M(0xd9a52e, { emissive: 0x4a3000 }), s * .038, .05, .099));
    else { const wh = part(G3.sph(.0095, 10, 8), M(0xe4ddd0, { roughness: .4 }), s * .038, .051, .097); wh.scale.set(1.25, .8, .6); head.add(wh); head.add(part(G3.sph(.0068, 8, 6), M(st.eyes || 0x2e2116, { roughness: .3 }), s * .038, .051, .101)); }
    const brow = part(G3.box(.044, .009, .018), M(orc ? 0x1a1410 : st.hair, { roughness: .9 }), s * .04, .072, .102, 0, 0, s * (orc ? -.4 : -.14)); head.add(brow);
    if (!orc && !st.elf) { const ear = part(G3.sph(.024, 8, 6), skin, s * .098, .035, 0); ear.scale.set(.45, 1, .75); head.add(ear); }
  }
  if (orc || st.elf) for (const s of [-1, 1]) head.add(part(G3.cone(.03, orc ? .13 : .085, 5), skin, s * .105, .06, -.01, 0, 0, -s * 1.25));
  if (!orc) { head.add(part(G3.box(.042, .007, .01), M(0x6e3a2e), 0, -.024, .1)); head.add(part(G3.box(.03, .006, .012), shade, 0, -.036, .097)); }
  if (orc) { head.add(part(G3.box(.085, .028, .035), skin, 0, -.035, .1)); for (const sg of [-1, 1]) head.add(part(G3.cone(.009, .038, 4), M(0xe9e1cc), sg * .028, -.008, .118)); }
  if (st.handFace) { const h = handMark(1.25); h.position.set(.01, .03, .108); h.rotation.z = -.1; head.add(h); }
  if (st.woad) for (const sg of [-1, 1]) for (const dx of [0, .02]) head.add(part(G3.box(.01, .07, .01), M(st.woad), sg * (.052 + dx), .0, .097, 0, sg * .5, 0));
  if (st.paint) head.add(part(G3.box(.16, .02, .01), M(st.paint), 0, .03, .105));
  // hair
  const hair = M(st.hair, { roughness: .85, map: leatherTex() });
  if ((st.helm === 'none' || st.longHair || st.robe) && !st.bald) {
    // a crown of hair over the top and a fall at the back and sides, leaving the face free
    const h = part(G3.sph(.114, 16, 10, 0, Math.PI * 2, 0, Math.PI * .3), hair, 0, .05, -.006); h.scale.set(.96, 1.08, 1.06); head.add(h);
    const hb = part(G3.sph(.114, 16, 10, Math.PI / 2 + .9, Math.PI * 2 - 1.8, 0, Math.PI * .58), hair, 0, .05, -.006); hb.scale.set(.96, 1.08, 1.06); head.add(hb);
    if (st.longHair || st.robe) for (let i = 0; i < 7; i++) {
      const a = (i / 6 - .5) * 2.6, x0 = Math.sin(a) * .1, z0 = Math.cos(a) * -.06 - .02;
      head.add(limb([x0, .06, z0], [x0 * 1.25, (st.gown ? -.34 : -.14) - (i % 2) * .03, z0 - .04 - Math.abs(Math.sin(a)) * .01], .026, hair));
    }
  }
  if (st.wild) for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 1.6 + 2.4; head.add(part(G3.cone(.03, .14, 4), hair, Math.sin(a) * .1, .08 + (i % 2) * .03, Math.cos(a) * .1 - .02, -Math.cos(a) * .9, 0, Math.sin(a) * .9)); }
  if (st.beard) {
    if (st.beard < .08) { // a short, trimmed beard along the jaw, with moustache
      // jaw-line beard: a thin shell over the lower jaw and chin, leaving the cheeks free
      const b = part(G3.sph(.084, 16, 10, -Math.PI * .42, Math.PI * .84, Math.PI * .52, Math.PI * .36), hair, 0, -.018, .03); b.scale.set(1.01, .78, .99); head.add(b);
      for (const sg of [-1, 1]) head.add(part(G3.box(.03, .01, .012), hair, sg * .02, -.006, .101, 0, 0, sg * -.25));
    } else {
      const L = st.beard * 1.25;
      const b = part(G3.lathe([[0, -L], [.025, -L * .96], [.06, -L * .72], [.085, -L * .4], [.075, -L * .08], [0, 0]], 12), hair, 0, -.02, .055); b.scale.z = .62; head.add(b);
      head.add(part(G3.box(.08, .016, .02), hair, 0, -.01, .1));
    }
  }
  // helmets
  const hm = st.helm, hM = hm === 'gondor' || hm === 'gondorCrest' ? (st.helmMetal === 'silver' ? SILVER() : METAL()) : METAL();
  if (hm === 'gondor' || hm === 'gondorCrest') {
    // the tall helm of Gondor, its cheek guards and the sea-bird wings
    const tall = hm === 'gondorCrest' ? .38 : .34;
    head.add(part(G3.lathe([[.127, -.035], [.129, .03], [.126, .09], [.114, .14], [.092, .18], [.066, .21], [.046, .25], [.03, .3], [.016, tall - .03], [.006, tall - .005], [0, tall]], 20), hM, 0, .02, 0));
    head.add(part(G3.box(.008, .2, .05), hM, 0, .2, 0));
    head.add(part(G3.tor(.124, .012), hM, 0, .0, 0, Math.PI / 2));
    head.add(part(G3.box(.018, .085, .02), hM, 0, .035, .12));
    for (const s of [-1, 1]) {
      const ch = part(G3.box(.012, .13, .1), hM, s * .112, -.03, .04, 0, -s * .25, s * .08); head.add(ch);
      const wing = new THREE.Group(); wing.position.set(s * .122, .1, -.02); wing.rotation.set(0, s * -.12, s * -.18); head.add(wing);
      for (let i = 0; i < 5; i++) {
        const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(.035, .08 + i * .02, -.05 - i * .02, .18 + i * .025); sh.quadraticCurveTo(-.025, .06, 0, 0);
        const f = part(slab(sh, .006, .002), SILVER(), 0, -i * .014, -i * .026, 0, -Math.PI / 2, 0); wing.add(f);
      }
    }
  } else if (hm === 'galadhrim' || hm === 'galadhrimCrest') {
    // the tall, narrow Galadhrim helm: a bowl drawn up to a point, a leaf-shaped crest and swept cheek guards
    const gm = ELVGOLD();
    const hl = part(G3.lathe([[.122, -.04], [.124, .03], [.118, .09], [.1, .14], [.078, .18], [.052, .22], [.03, .26], [.012, .29], [0, .3]], 18), gm, 0, .02, -.01); hl.scale.z = 1.12; head.add(hl);
    const crest = new THREE.Shape(); crest.moveTo(0, 0); crest.quadraticCurveTo(.1, .05, .07, .2); crest.quadraticCurveTo(.03, .3, -.02, .34); crest.quadraticCurveTo(-.02, .15, -.12, .02); crest.closePath();
    const cr = part(slab(crest, .008, .002), gm, 0, .15, -.02, 0, -Math.PI / 2, 0); cr.scale.set(.62, .62, 1); head.add(cr);
    head.add(part(G3.tor(.122, .009), gm, 0, .0, -.01, Math.PI / 2));
    for (const s of [-1, 1]) {
      const ck = new THREE.Shape(); ck.moveTo(0, .05); ck.quadraticCurveTo(.07, .02, .08, -.08); ck.quadraticCurveTo(.03, -.05, 0, -.1); ck.closePath();
      head.add(part(slab(ck, .008, .002), gm, s * .113, .0, .01, 0, s > 0 ? Math.PI / 2 + .25 : -Math.PI / 2 - .25, 0));
    }
    if (hm === 'galadhrimCrest') { const fl = part(G3.box(.012, .045, .18), CLOTH(0x2c3743), 0, .33, -.08, -.7); head.add(fl); }
  } else if (hm === 'numenor' || hm === 'numenorCrest') {
    // the high helm of Númenor: a tall silver bowl drawn up to a spike, a ridge from brow to crown and great swept wings
    const sm = SILVER(), tall = hm === 'numenorCrest' ? .36 : .33;
    head.add(part(G3.lathe([[.128, -.04], [.13, .03], [.126, .1], [.114, .16], [.096, .21], [.074, .25], [.052, .28], [.032, .305], [.014, tall - .01], [0, tall]], 20), sm, 0, .02, 0));
    head.add(part(G3.box(.01, .2, .055), sm, 0, .17, -.01));
    head.add(part(G3.tor(.127, .013), sm, 0, -.005, 0, Math.PI / 2));
    head.add(part(G3.box(.02, .1, .02), sm, 0, .03, .124));
    for (const s of [-1, 1]) {
      head.add(part(G3.box(.012, .14, .11), sm, s * .114, -.035, .035, 0, -s * .22, s * .06));
      const wing = new THREE.Group(); wing.position.set(s * .12, .14, -.03); wing.rotation.set(0, s * -.1, s * -.12); head.add(wing);
      for (let i = 0; i < 6; i++) {
        const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(.04, .1 + i * .02, -.05 - i * .025, .24 + i * .02); sh.quadraticCurveTo(-.03, .07, 0, 0);
        wing.add(part(slab(sh, .006, .002), sm, 0, -i * .016, -i * .03, 0, -Math.PI / 2, 0));
      }
    }
    if (hm === 'numenorCrest') head.add(part(G3.sph(.026, 10, 8), sm, 0, tall + .03, 0));
  } else if (hm === 'rivendell' || hm === 'rivendellCrest') {
    // the gilded helm of the Noldor: a smooth bowl swept back into a tall leaf-blade crest, with curved cheek guards
    const gm = ELVGOLD();
    const hl = part(G3.lathe([[.124, -.04], [.126, .04], [.118, .1], [.098, .15], [.07, .19], [.04, .215], [0, .225]], 18), gm, 0, .02, -.005); hl.scale.z = 1.1; head.add(hl);
    const crest = new THREE.Shape(); crest.moveTo(-.05, 0); crest.quadraticCurveTo(.06, .1, .2, .34); crest.quadraticCurveTo(.14, .14, .1, 0); crest.closePath();
    const cr = part(slab(crest, .01, .002), gm, 0, .12, -.04, 0, Math.PI / 2, 0); cr.rotation.x = .25; head.add(cr);
    head.add(part(G3.tor(.124, .01), gm, 0, -.005, -.005, Math.PI / 2));
    head.add(part(G3.box(.016, .07, .016), gm, 0, .03, .125));
    for (const s of [-1, 1]) {
      const ck = new THREE.Shape(); ck.moveTo(0, .06); ck.quadraticCurveTo(.08, .03, .07, -.09); ck.quadraticCurveTo(.03, -.06, 0, -.11); ck.closePath();
      head.add(part(slab(ck, .008, .002), gm, s * .114, -.005, .02, 0, s > 0 ? Math.PI / 2 + .3 : -Math.PI / 2 - .3, 0));
    }
    if (hm === 'rivendellCrest') head.add(part(G3.box(.012, .05, .22), CLOTH(0x5a1e2a), 0, .3, -.16, -.9));
  } else if (hm === 'rohan' || hm === 'rohanCrest') {
    head.add(part(G3.sph(.125, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), METAL(), 0, .05, 0));
    head.add(part(G3.cone(.035, .1, 8), GOLD(), 0, .2, 0));
    head.add(part(G3.box(.16, .025, .02), GOLD(), 0, .07, .118));
    head.add(part(G3.box(.018, .07, .02), METAL(), 0, .025, .122));
    for (const s of [-1, 1]) head.add(part(G3.box(.012, .1, .09), METAL(), s * .118, .0, .04, 0, -s * .2, 0));
    if (hm === 'rohanCrest') head.add(part(G3.box(.025, .1, .3), M(0xeae2cf, { roughness: 1 }), 0, .21, -.08, -.2));
  } else if (hm === 'orc' || hm === 'orcCrest') {
    head.add(part(G3.lathe([[.135, -.02], [.13, .06], [.1, .15], [.05, .23], [0, .26]], 7), DARKMETAL(), 0, .04, .01));
    head.add(part(G3.cone(.02, .1, 4), DARKMETAL(), 0, .3, -.02));
    head.add(part(G3.box(.11, .03, .02), M(0x5a2a1c, { metalness: .4, roughness: .6 }), 0, .07, .128));
    for (const sg of [-1, 1]) head.add(part(G3.cone(.018, .07, 4), DARKMETAL(), sg * .1, .12, .06, .3, 0, -sg * .9));
    if (hm === 'orcCrest') head.add(part(G3.box(.025, .14, .22), CLOTH(0x5a1f17), 0, .26, 0));
  } else if (hm === 'uruk') {
    const hl = part(G3.lathe([[.138, -.03], [.137, .04], [.125, .1], [.095, .16], [.05, .2], [0, .21]], 16), DARKMETAL(), 0, .03, -.005); hl.scale.set(1, 1, 1.12); head.add(hl);
    head.add(part(G3.box(.022, .07, .26), DARKMETAL(), 0, .2, -.01));
    for (const sg of [-1, 1]) head.add(part(G3.box(.02, .13, .1), DARKMETAL(), sg * .124, -.01, .04, 0, -sg * .1, sg * .1));
    head.add(part(G3.cyl(.148, .156, .025, 18), DARKMETAL(), 0, .045, -.01));
    head.add(part(G3.box(.12, .015, .02), DARKMETAL(), 0, .045, .145));
    const h = handMark(.9); h.position.set(0, .095, .142); h.rotation.x = -.25; head.add(h);
  } else if (hm === 'dwarf') {
    head.add(part(G3.lathe([[.13, -.02], [.131, .04], [.122, .1], [.098, .15], [.06, .18], [0, .19]], 18), METAL(), 0, .04, 0));
    head.add(part(G3.tor(.13, .016), GOLD(), 0, .045, 0, Math.PI / 2));
    head.add(part(G3.box(.026, .1, .026), METAL(), 0, .02, .125));
    for (const s of [-1, 1]) { head.add(part(G3.box(.014, .12, .09), METAL(), s * .118, -.02, .03, 0, -s * .2, 0)); head.add(part(G3.sph(.012, 6, 5), GOLD(), s * .09, .09, .09)); }
    head.add(part(G3.cone(.02, .06, 6), GOLD(), 0, .245, 0));
  } else if (hm === 'swan' || hm === 'swanPlain') {
    const hl = part(G3.lathe([[.13, -.03], [.128, .05], [.11, .13], [.07, .19], [.02, .22], [0, .22]], 16), METAL(), 0, .03, 0); hl.scale.z = 1.08; head.add(hl);
    head.add(part(G3.box(.02, .08, .02), METAL(), 0, .01, .127));
    if (hm === 'swan') for (const sg of [-1, 1]) { const w = part(G3.box(.012, .16, .1), M(0xf6f4ee), sg * .13, .17, -.02, -.3, 0, sg * .5); head.add(w); }
    else head.add(part(G3.box(.02, .06, .22), CLOTH(0x2b4f8a), 0, .2, -.02));
  } else if (hm === 'dunHelm' || hm === 'dunCrest') {
    head.add(part(G3.cone(.128, .17, 10), M(0x5e5a55, { metalness: .5, roughness: .5 }), 0, .14, 0));
    head.add(part(G3.box(.02, .08, .02), M(0x5e5a55, { metalness: .5, roughness: .5 }), 0, .02, .122));
    head.add(part(G3.tor(.122, .016), LEATHER(), 0, .07, 0, Math.PI / 2));
    if (hm === 'dunCrest') head.add(part(G3.box(.025, .12, .22), CLOTH(0x8a2a1e), 0, .24, -.02));
  } else if (hm === 'horned') {
    head.add(part(G3.sph(.122, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), M(0x6a5a48, { metalness: .4, roughness: .55 }), 0, .06, 0));
    for (const s of [-1, 1]) head.add(part(G3.cone(.034, .26, 6), M(0xe3d6b8), s * .13, .2, 0, 0, 0, -s * .7));
    head.add(part(G3.tor(.11, .02), LEATHER(), 0, .08, 0, Math.PI / 2));
  } else if (HELMS[hm]) HELMS[hm](head, st);
  if (st.circlet) head.add(part(G3.tor(.112, .01), st.circlet === 'gold' ? GOLD() : SILVER(), 0, .09, 0, Math.PI / 2 - .1));
  if (st.crown) { // a winged circlet with a blue stone
    head.add(part(G3.tor(.112, .012), SILVER(), 0, .095, 0, Math.PI / 2 - .12));
    const gem = part(new THREE.OctahedronGeometry(.018), M(0x1f3f8a, { metalness: .3, roughness: .15 }), 0, .1, .118); gem.scale.y = 1.3; head.add(gem);
    for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(.03, .02, .06, .05); sh.quadraticCurveTo(.03, .005, 0, -.01); head.add(part(slab(sh, .004, .001), SILVER(), s * .05, .1, .1, 0, s > 0 ? -.6 : Math.PI + .6, 0)); }
  }
  if (st.braid) head.add(limb([0, .02, -.1], [.02, -.32, -.14], .03, hair));
  if (st.beard > .2) for (const sg of [-1, 1]) { head.add(limb([sg * .04, -.1, .1], [sg * .05, -.3, .08], .018, hair)); head.add(part(G3.cyl(.022, .022, .02, 8), GOLD(), sg * .05, -.3, .08)); }
  if (st.bones) { for (const sg of [-1, 0, 1]) head.add(part(G3.cone(.022, .14 + (sg ? 0 : .05), 5), M(0xe6dcc4), sg * .07, .19, -.02, -.2, 0, -sg * .35)); head.add(part(G3.tor(.11, .015), M(0x6a4a2a), 0, .1, 0, Math.PI / 2)); }
  // cloak: outer cloth, inner lining and an embroidered hem where there is one
  if (st.cape) {
    const pts = [[.17, .43], [.2, .4], [.235, .25], [.27, .0], [.31, -.25], [.345, -.47]];
    const tl = Math.PI * 1.15, ts = Math.PI - tl / 2;
    up.add(part(G3.lathe(pts, 22, ts, tl), TEXM(cloakTex(st.cape, st.capeTrim != null ? st.capeTrim : null), { side: CAPE_OUT }), 0, 0, -.015));
    up.add(part(G3.lathe(pts.map(([r, y]) => [r - .008, y]), 22, ts, tl), M(st.lining || st.cape, { map: weaveTex(), roughness: .93, side: CAPE_IN }), 0, 0, -.015));
    if (st.leafBrooch) { const lf = new THREE.Shape(); lf.moveTo(0, -.04); lf.quadraticCurveTo(.028, -.005, 0, .045); lf.quadraticCurveTo(-.028, -.005, 0, -.04); up.add(part(slab(lf, .008, .002), LEAF(), 0, .37, .135, -.3)); up.add(part(G3.box(.003, .07, .004), SILVER(), 0, .37, .141, -.3)); }
    else for (const s of [-1, 1]) up.add(part(G3.cyl(.024, .024, .012, 10), st.gilt ? GOLD() : SILVER(), s * .14, .38, .1, Math.PI / 2 - .3));
  }
  g.userData.to = up; g.userData.headY = hy; g.userData.head = head;
  return g;
}

/* wapens en uitrusting */
// a banner on a pole, carried on the figure's back (also added to a sculpted figure that has none)
function bannerPole(up, gear) {
  const b = new THREE.Group(); b.position.set(-.12, 0, -.12); up.add(b);
  b.add(part(G3.cyl(.02, .02, 2.5, 6), M(0x5a4130), 0, .75, 0));
  b.add(part(G3.box(.56, .025, .025), M(0x5a4130), -.26, 1.98, 0));
  b.add(part(G3.cone(.04, .12, 6), gear.bannerKind === 'gondor' ? METAL() : gear.bannerKind === 'rohan' ? GOLD() : DARKMETAL(), 0, 2.06, 0));
  const geo = new THREE.PlaneGeometry(.5, .76, 6, 8), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin((x + .25) * 8 + y * 2) * .035); }
  geo.computeVertexNormals();
  b.add(part(geo, new THREE.MeshStandardMaterial({ map: bannerTex(gear.bannerKind), side: THREE.DoubleSide, roughness: .9 }), -.27, 1.6, 0, 0, .25, 0));
}

function arm(g, gear) {
  const up = g.userData.to;
  const R = [.27, .05, .27], L = [-.2, .1, .26];
  const hand = new THREE.Group(); hand.position.set(...R); up.add(hand);
  const off = new THREE.Group(); off.position.set(...L); up.add(off);
  if (gear.staff) {
    const light = gear.staff !== 0x1c1a18;
    if (light) { // Gandalf's white staff, knotted at the head
      hand.add(part(G3.cyl(.017, .024, 1.35, 8), M(gear.staff, { roughness: .6 }), 0, .2, 0));
      for (let i = 0; i < 3; i++) hand.add(part(G3.sph(.028, 8, 6), M(gear.staff, { roughness: .6 }), Math.sin(i * 2.1) * .02, .82 + i * .04, Math.cos(i * 2.1) * .02));
      hand.add(part(G3.sph(.04, 10, 8), M(0xfbf7ea, { emissive: 0xb8b3a0, emissiveIntensity: .9, roughness: .3 }), 0, .93, 0));
    } else { // Saruman's black iron staff: four curved prongs around a dark stone
      const iron = M(0x1e1d21, { map: steelTex(), metalness: .8, roughness: .35 });
      hand.add(part(G3.cyl(.016, .022, 1.45, 8), iron, 0, .24, 0));
      for (let i = 0; i < 4; i++) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(.07, .06, .03, .2); sh.lineTo(.018, .19); sh.quadraticCurveTo(.045, .07, 0, .02); sh.closePath(); hand.add(part(slab(sh, .01, .002), iron, 0, .92, 0, 0, i * Math.PI / 2, 0)); }
      hand.add(part(G3.sph(.042, 10, 8), M(0x2a2733, { metalness: .4, roughness: .12, emissive: 0x15121e }), 0, 1.02, 0));
      hand.add(part(G3.tor(.03, .008), iron, 0, .92, 0, Math.PI / 2));
    }
  }
  if (gear.sword && gear.elvish) {
    // an Elven blade: slim and gently curved, a long grip for one or two hands, a swept guard
    const sw = new THREE.Group(); sw.rotation.x = .35; hand.add(sw);
    const L = .62, bl = new THREE.Shape();
    bl.moveTo(-.016, 0); bl.quadraticCurveTo(-.02, L * .5, .004, L * .92); bl.lineTo(.03, L); bl.quadraticCurveTo(.022, L * .55, .018, 0); bl.closePath();
    sw.add(part(slab(bl, .007, .002), SILVER(), 0, .07, 0));
    const qu = new THREE.Shape(); qu.moveTo(-.08, .03); qu.quadraticCurveTo(-.04, 0, 0, -.004); qu.quadraticCurveTo(.04, 0, .08, .03); qu.lineTo(.075, .04); qu.quadraticCurveTo(0, .016, -.075, .04); qu.closePath();
    sw.add(part(slab(qu, .02, .003), gear.gilded ? ELVGOLD() : SILVER(), 0, .05, 0));
    sw.add(part(G3.cyl(.015, .015, .17, 8), DLEATHER(), 0, -.04, 0));
    for (let i = 0; i < 5; i++) sw.add(part(G3.tor(.016, .003), gear.gilded ? ELVGOLD() : LEATHER(), 0, -.11 + i * .035, 0, Math.PI / 2 + .3));
    sw.add(part(G3.cone(.02, .05, 6), gear.gilded ? ELVGOLD() : SILVER(), 0, -.15, 0, Math.PI));
  } else if (gear.sword) {
    // a straight sword: blade with a fuller, curved quillons, wrapped grip, pommel
    const sw = new THREE.Group(); sw.rotation.x = .35; hand.add(sw);
    const L = gear.gold ? .66 : .56, bl = new THREE.Shape();
    bl.moveTo(-.022, 0); bl.lineTo(-.02, L * .82); bl.lineTo(0, L); bl.lineTo(.02, L * .82); bl.lineTo(.022, 0); bl.closePath();
    sw.add(part(slab(bl, .008, .003), SILVER(), 0, .07, 0));
    sw.add(part(G3.box(.008, L * .7, .012), DARKMETAL(), 0, .07 + L * .38, 0));
    const gm = gear.gold ? GOLD() : METAL();
    const qu = new THREE.Shape(); qu.moveTo(-.1, .02); qu.quadraticCurveTo(-.05, -.005, 0, -.005); qu.quadraticCurveTo(.05, -.005, .1, .02); qu.lineTo(.1, .035); qu.quadraticCurveTo(.05, .015, 0, .02); qu.quadraticCurveTo(-.05, .015, -.1, .035); qu.closePath();
    sw.add(part(slab(qu, .03, .004), gm, 0, .045, 0));
    sw.add(part(G3.cyl(.017, .017, .11, 8), DLEATHER(), 0, -.01, 0));
    for (let i = 0; i < 4; i++) sw.add(part(G3.tor(.018, .004), LEATHER(), 0, -.05 + i * .027, 0, Math.PI / 2 + .3));
    sw.add(part(gear.gold ? new THREE.OctahedronGeometry(.03) : G3.sph(.026, 10, 8), gm, 0, -.08, 0));
  }
  if (gear.axe) {
    const ax = new THREE.Group(); ax.rotation.x = .3; hand.add(ax);
    ax.add(part(G3.cyl(.018, .02, .78, 6), LEATHER(), 0, .22, 0));
    ax.add(part(G3.cyl(.15, .15, .025, 12, false, -.9, 1.8), METAL(), .05, .52, 0, Math.PI / 2, 0, Math.PI / 2));
  }
  if (gear.greatAxe || gear.bigAxe) {
    // a Beorning axe: an ash haft, wrapped grip, a broad bearded head and (for the great axe) a back spike
    const big = !!gear.greatAxe, L = big ? 1.2 : .86, t = new THREE.Group(); hand.add(t);
    t.rotation.set(.15, 0, big ? -.2 : -.32);
    t.add(part(G3.cyl(.02, .025, L, 8), M(0x6b4a2c, { map: leatherTex(), roughness: .75 }), 0, L / 2 - .2, 0));
    for (let i = 0; i < 4; i++) t.add(part(G3.tor(.026, .005), LEATHER(), 0, -.08 + i * .05, 0, Math.PI / 2 + .3));
    const k = big ? 1 : .72, sh = new THREE.Shape();
    sh.moveTo(0, -.05 * k); sh.lineTo(.08 * k, -.06 * k); sh.quadraticCurveTo(.17 * k, -.12 * k, .2 * k, -.24 * k);
    sh.quadraticCurveTo(.3 * k, -.06 * k, .26 * k, .13 * k); sh.quadraticCurveTo(.17 * k, .09 * k, .08 * k, .06 * k); sh.lineTo(0, .05 * k); sh.closePath();
    const top = L - .26;
    t.add(part(slab(sh, .014, .003), M(0x8d9298, { map: steelTex(), metalness: .75, roughness: .38 }), .015, top, 0));
    t.add(part(G3.box(.05, .13 * k, .045), DARKMETAL(), 0, top, 0));
    if (big) { t.add(part(G3.cone(.025, .14, 5), DARKMETAL(), -.09, top, 0, 0, 0, Math.PI / 2)); t.add(part(G3.cone(.02, .08, 5), DARKMETAL(), 0, L - .16, 0)); }
  }
  if (gear.beltAxe) { const b = new THREE.Group(); b.position.set(-.2, -.18, .1); b.rotation.set(.1, 0, 2.7); up.add(b); b.add(part(G3.cyl(.013, .015, .42, 6), M(0x6b4a2c), 0, .12, 0)); b.add(part(G3.cyl(.08, .08, .014, 10, false, -.9, 1.8), DARKMETAL(), .03, .3, 0, Math.PI / 2, 0, Math.PI / 2)); }
  if (gear.twin) {
    for (const [grp, sgn] of [[hand, 1], [off, -1]]) {
      const sw = new THREE.Group(); sw.rotation.set(.35, 0, sgn * .15); grp.add(sw);
      sw.add(part(G3.box(.035, .5, .01), METAL(), 0, .3, 0)); sw.add(part(G3.cone(.025, .06, 4), METAL(), 0, .58, 0));
      sw.add(part(G3.box(.14, .02, .03), M(0xcfd3d8, { metalness: .8, roughness: .3 }), 0, .05, 0)); sw.add(part(G3.cyl(.014, .014, .09, 6), LEATHER(), 0, 0, 0));
    }
  }
  if (gear.dualAxe) for (const grp of [hand, off]) {
    const ax = new THREE.Group(); ax.rotation.x = .3; grp.add(ax);
    ax.add(part(G3.cyl(.016, .018, .55, 6), M(0x6b4a2c), 0, .2, 0));
    ax.add(part(G3.cyl(.12, .12, .022, 10, false, -.9, 1.8), M(0x6a6560, { metalness: .6, roughness: .45 }), .04, .42, 0, Math.PI / 2, 0, Math.PI / 2));
  }
  if (gear.crossbow) {
    const cb = new THREE.Group(); cb.position.set(.03, .1, .05); off.add(cb);
    cb.add(part(G3.box(.05, .05, .5), M(0x3a2a1e), 0, 0, .05));
    const lim = new THREE.TorusGeometry(.26, .014, 5, 14, Math.PI * .8); lim.rotateZ(Math.PI * .1); lim.rotateX(Math.PI / 2);
    cb.add(part(lim, DARKMETAL(), 0, .02, .22, 0, 0, 0));
    cb.add(part(G3.box(.42, .004, .004), M(0xe9e3cf), 0, .02, .1));
    const q = part(G3.cyl(.05, .045, .34, 8), LEATHER(), .1, .25, -.2, 0, 0, .3); up.add(q);
  }
  if (gear.club) {
    const cl = new THREE.Group(); cl.rotation.x = .35; hand.add(cl);
    cl.add(part(G3.cyl(.05, .022, .62, 7), M(0x6b4a2c, { roughness: .95, flatShading: true }), 0, .28, 0));
    for (let i = 0; i < 4; i++) cl.add(part(G3.cone(.012, .05, 4), METAL(), Math.sin(i * 1.6) * .045, .45 + i * .04, Math.cos(i * 1.6) * .045, Math.cos(i * 1.6) * 1.4, 0, -Math.sin(i * 1.6) * 1.4));
  }
  if (gear.twoH && gear.crude) {
    const t = new THREE.Group(); t.rotation.set(.15, 0, -.2); hand.add(t);
    t.add(part(G3.cyl(.022, .026, 1.1, 6), M(0x6b4a2c, { roughness: .95 }), 0, .4, 0));
    const hd = part(G3.cyl(.2, .2, .03, 7, false, -1, 2), M(0x5e5a55, { metalness: .5, roughness: .55, flatShading: true }), .07, .85, 0, Math.PI / 2, 0, Math.PI / 2); t.add(hd);
    t.add(part(G3.box(.06, .1, .06), LEATHER(), 0, .85, 0));
  } else if (gear.twoH) {
    const t = new THREE.Group(); t.rotation.set(.15, 0, -.2); hand.add(t);
    t.add(part(G3.box(.055, .95, .016), gear.orcish ? DARKMETAL() : METAL(), 0, .5, 0));
    t.add(part(G3.box(.22, .035, .05), DARKMETAL(), 0, .03, 0));
    t.add(part(G3.cyl(.018, .018, .22, 6), LEATHER(), 0, -.09, 0));
  }
  if (gear.spear) {
    // ash shaft, leather grip, a socketed leaf-shaped head and an iron butt-spike
    const sp = new THREE.Group(); sp.rotation.x = .12; hand.add(sp);
    const wood = M(gear.crude ? 0x6b4a2c : 0x5e4330, { map: leatherTex(), roughness: .7 });
    const PL = gear.pike ? 2.7 : 1.95; if (gear.pike) sp.position.y = -.35;
    sp.add(part(G3.cyl(.017, .019, PL, 8), wood, 0, .6 + (PL - 1.95) / 2, 0));
    sp.add(part(G3.cyl(.022, .022, .16, 8), DLEATHER(), 0, .0, 0));
    for (let i = 0; i < 5; i++) sp.add(part(G3.tor(.022, .004), LEATHER(), 0, -.06 + i * .03, 0, Math.PI / 2 + .35));
    const head = new THREE.Shape(); head.moveTo(0, 0); head.quadraticCurveTo(.055, .07, .03, .17); head.lineTo(0, .26); head.lineTo(-.03, .17); head.quadraticCurveTo(-.055, .07, 0, 0);
    const hm = gear.crude ? M(0x5e5a55, { metalness: .45, roughness: .6 }) : SILVER();
    const hy = 1.6 + (PL - 1.95), hs = gear.elvish ? 1.35 : 1;
    const sh2 = part(slab(head, .01, .004), hm, 0, hy, 0); sh2.scale.set(gear.elvish ? .8 : 1, hs, 1); sp.add(sh2);
    sp.add(part(G3.box(.006, .2 * hs, .02), hm, 0, hy + .1 * hs, 0));
    sp.add(part(G3.cyl(.016, .024, .09, 8), gear.gilded ? ELVGOLD() : hm, 0, hy - .04, 0));
    sp.add(part(G3.tor(.022, .006), gear.gilded ? ELVGOLD() : hm, 0, hy - .08, 0, Math.PI / 2));
    sp.add(part(G3.cone(.02, .08, 8), DARKMETAL(), 0, -.4, 0, Math.PI));
  }
  if (gear.blade) {
    // Uruk-hai: a heavy cleaver-like blade with a hooked spine; orcs: a crooked, notched scimitar
    const bl = new THREE.Group(); bl.rotation.set(.3, 0, -.25); hand.add(bl);
    const L = gear.bigBlade ? .58 : .46, sh = new THREE.Shape();
    if (gear.bigBlade) { sh.moveTo(-.03, 0); sh.lineTo(-.034, L * .7); sh.lineTo(-.02, L); sh.lineTo(.05, L * .9); sh.lineTo(.062, L * .62); sh.lineTo(.045, L * .55); sh.lineTo(.05, L * .3); sh.lineTo(.03, 0); sh.closePath(); }
    else { sh.moveTo(-.022, 0); sh.quadraticCurveTo(-.03, L * .5, .02, L); sh.quadraticCurveTo(.03, L * .7, .048, L * .5); sh.lineTo(.036, L * .44); sh.lineTo(.04, L * .3); sh.quadraticCurveTo(.032, L * .15, .024, 0); sh.closePath(); }
    const bm = M(0x6d6660, { map: steelTex(), metalness: .75, roughness: .5 });
    bl.add(part(slab(sh, .01, .003), bm, 0, .07, 0));
    bl.add(part(G3.box(.006, L * .8, .016), DARKMETAL(), -.018, .07 + L * .42, 0));
    bl.add(part(G3.box(gear.bigBlade ? .14 : .1, .028, .04), DARKMETAL(), 0, .06, 0));
    bl.add(part(G3.cyl(.019, .019, .13, 8), DLEATHER(), 0, -.01, 0));
    for (let i = 0; i < 3; i++) bl.add(part(G3.tor(.02, .004), LEATHER(), 0, -.05 + i * .035, 0, Math.PI / 2 + .3));
    bl.add(part(G3.cone(.024, .05, 5), DARKMETAL(), 0, -.09, 0, Math.PI));
    if (gear.dualBlade) { const b2 = bl.clone(); b2.rotation.set(.3, 0, .25); off.add(b2); }
  }
  if (gear.brand) {
    hand.add(part(G3.cyl(.022, .026, .52, 6), M(0x4b3522), 0, .2, 0, .2));
    hand.add(part(G3.cone(.07, .22, 7), M(0xffb347, { emissive: 0xff6a00, emissiveIntensity: 1.2, roughness: .4 }), 0, .5, .06, .2));
    hand.add(part(G3.cone(.04, .14, 6), M(0xfff1b0, { emissive: 0xffc04a, emissiveIntensity: 1.4 }), 0, .5, .065, .2));
  }
  if (gear.bow) {
    // a recurved bow held upright: two limbs bending forward with curled tips, a wrapped grip and its string
    const pts = [[0, -.48, -.03], [0, -.42, .02], [0, -.28, .07], [0, -.1, .085], [0, 0, .08], [0, .1, .085], [0, .28, .07], [0, .42, .02], [0, .48, -.03]].map(p => new THREE.Vector3(...p));
    const bowG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .014, 6, false);
    off.add(part(bowG, M(gear.bowCol || 0x5a3a22, { map: leatherTex(), roughness: .55 }), 0, .14, -.02));
    if (gear.elvish) for (const y of [-.32, .32]) off.add(part(G3.tor(.016, .004), ELVGOLD(), 0, .14 + y, .07 - Math.abs(y) * .05, Math.PI / 2));
    off.add(part(G3.box(.003, .95, .003), M(0xf1ead6), 0, .14, -.048));
    off.add(part(G3.cyl(.02, .02, .1, 8), DLEATHER(), 0, .14, .06));
    const q = part(G3.cyl(.065, .055, .46, 8), LEATHER(), .1, .2, -.2, 0, 0, .35); up.add(q);
    for (let i = 0; i < 5; i++) up.add(part(G3.box(.014, .09, .04), M(gear.fletch || 0xe9e3cf), .0 + i * .022, .46, -.2 + (i % 2) * .025, 0, 0, .35));
  }
  if (gear.tspear) for (let k = 0; k < 3; k++) up.add(part(G3.cyl(.011, .011, .72, 4), M(0x6a5038), -.1 + k * .04, .2, -.18, .15, 0, .2));
  if (gear.shield) {
    const t = gear.shield, sh = new THREE.Group(); off.add(sh); sh.position.z = .05;
    if (SHIELDS[t]) SHIELDS[t](sh);
    else if (t === 'lorien' || t === 'rivendell') {
      // a slender Elven shield, pointed at both ends, with a gilded rim and a leaf on its face
      const k = new THREE.Shape(); k.moveTo(0, .3); k.quadraticCurveTo(.2, .12, .15, -.08); k.quadraticCurveTo(.1, -.22, 0, -.3); k.quadraticCurveTo(-.1, -.22, -.15, -.08); k.quadraticCurveTo(-.2, .12, 0, .3);
      const back = part(slab(k, .02, .004), ELVGOLD(), 0, 0, -.004); back.scale.set(1.07, 1.05, 1); sh.add(back);
      sh.add(part(slab(k, .026, .002), TEXM(shieldTex(t), { roughness: .7 }), 0, 0, .006));
      sh.add(part(G3.box(.012, .5, .012), ELVGOLD(), 0, 0, .024));
    } else if (t === 'gondor' || t === 'dolamroth' || t === 'uruk') {
      // a kite shield (tall and square-topped for the Uruk-hai) with a metal rim and rivets
      const w = t === 'uruk' ? .34 : .34, h = t === 'uruk' ? .56 : .52, k = new THREE.Shape();
      if (t === 'uruk') { k.moveTo(-w / 2, h / 2); k.lineTo(w / 2, h / 2); k.lineTo(w / 2 * .92, -h / 2 + .06); k.lineTo(0, -h / 2); k.lineTo(-w / 2 * .92, -h / 2 + .06); k.closePath(); }
      else { k.moveTo(-w / 2, h * .36); k.quadraticCurveTo(0, h / 2 + .03, w / 2, h * .36); k.quadraticCurveTo(w / 2 * 1.02, -h * .05, 0, -h / 2); k.quadraticCurveTo(-w / 2 * 1.02, -h * .05, -w / 2, h * .36); }
      const rimM = t === 'uruk' ? DARKMETAL() : METAL();
      const back = part(slab(k, .02, .004), rimM, 0, 0, -.004); back.scale.set(1.07, 1.05, 1); sh.add(back);
      const face = part(slab(k, .026, .002), TEXM(shieldTex(t), { roughness: .75 }), 0, 0, .006); sh.add(face);
      const rv = t === 'uruk' ? DARKMETAL() : SILVER();
      for (const [x, y] of t === 'uruk' ? [[-.15, .26], [.15, .26], [-.15, -.18], [.15, -.18], [0, .26]] : [[-.155, .19], [.155, .19], [0, .265], [-.12, -.06], [.12, -.06], [0, -.24]]) sh.add(part(G3.sph(.011, 6, 5), rv, x, y, .024));
      if (t === 'uruk') for (const y of [.18, -.12]) sh.add(part(G3.box(.34, .022, .03), DARKMETAL(), 0, y, .02));
    } else {
      const r = t === 'light' ? .2 : t === 'orc' || t === 'moria' ? .23 : t === 'blackshield' ? .27 : .25, seg = t === 'orc' ? 7 : t === 'moria' ? 9 : 24, grim = t === 'moria' || t === 'blackshield';
      sh.add(part(G3.cyl(r, r * .96, .03, seg), TEXM(shieldTex(t === 'rohan' ? 'rohan' : t), { roughness: .8 }), 0, 0, 0, Math.PI / 2));
      sh.add(part(G3.tor(r, .016), t === 'rohan' ? GOLD() : t === 'light' ? LEATHER() : grim ? DARKMETAL() : METAL(), 0, 0, .01));
      if (grim) for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; sh.add(part(G3.cone(.018, .07, 4), DARKMETAL(), Math.cos(a) * (r + .025), Math.sin(a) * (r + .025), .01, 0, 0, a - Math.PI / 2)); }
      sh.add(part(G3.sph(.055, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), t === 'rohan' ? GOLD() : t === 'orc' ? M(0x8a2a1e) : grim ? DARKMETAL() : METAL(), 0, 0, .018, Math.PI / 2));
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; sh.add(part(G3.sph(.009, 6, 5), t === 'rohan' ? GOLD() : METAL(), Math.cos(a) * r * .86, Math.sin(a) * r * .86, .02)); }
    }
  }
  if (gear.banner) bannerPole(up, gear);
  if (gear.whip) { // a coiled leather whip at the hip, its lash hanging down
    const lea = M(0x2a1c12, { roughness: .9 });
    for (let i = 0; i < 3; i++) up.add(part(G3.tor(.07 - i * .006, .009), lea, -.2, -.12 - i * .012, .05, Math.PI / 2 + .3, 0, .2));
    up.add(part(G3.cyl(.006, .004, .4, 4), lea, -.24, -.32, .06, 0, 0, .15));
  }
  if (gear.horn) { const h = part(G3.cone(.06, .34, 10), M(0xe8dcbc), .22, .05, -.04, 0, 0, 1.3); up.add(h); up.add(part(G3.tor(.05, .012), GOLD(), .1, .08, -.04, 0, Math.PI / 2)); }
  for (const k in ARMS) if (gear[k]) ARMS[k](hand, off, up, gear);
  // a fighting stance: a blade held ready, leaning forward and out, each model a little different
  if ((gear.sword || gear.blade || gear.axe || gear.club || gear.dualAxe) && !gear.staff && !gear.banner && !gear.spear && !gear.pike && !gear.twoH) {
    const v = ((gear.pose || 0) * 7919 % 100) / 100;
    hand.rotation.x += .38 + v * .3; hand.rotation.z -= .12 + v * .18;
  }
  if ((gear.twoH || gear.greatAxe || gear.bigAxe) && !gear.banner) { hand.rotation.x += .25; hand.rotation.z += .25; }
}

/* gesculpte basis */
let baseTex = null;
function baseTexture() {
  if (baseTex) return baseTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#56692f'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(110,85,50,${.3 + Math.random() * .35})`; x.beginPath(); x.ellipse(Math.random() * 128, Math.random() * 128, 3 + Math.random() * 9, 2 + Math.random() * 6, Math.random() * 3, 0, 7); x.fill(); }
  for (let i = 0; i < 1400; i++) { const g = 80 + Math.random() * 80; x.fillStyle = `rgb(${g * .62 | 0},${g | 0},${g * .36 | 0})`; x.fillRect(Math.random() * 128, Math.random() * 128, 1, 2 + Math.random() * 2); }
  baseTex = new THREE.CanvasTexture(c); baseTex.encoding = THREE.sRGBEncoding; return baseTex;
}
function base(r, team) {
  // a sculpted base: bevelled rim in the army colour, earth, grass tufts, stones, a few flowers
  const g = new THREE.Group();
  g.add(part(G3.cyl(r * .95, r, .11, 48), M(0x2b2621, { roughness: .55 }), 0, .055, 0));
  g.add(part(G3.tor(r * .99, .02, Math.PI * 2), M(team, { roughness: .45, metalness: .2 }), 0, .095, 0, Math.PI / 2));
  g.add(part(G3.cyl(r * .93, r * .94, .025, 48), new THREE.MeshStandardMaterial({ map: baseTexture(), roughness: 1 }), 0, .118, 0));
  const tuftM = [FLAT(0x6f8a3a), FLAT(0x5b7430), FLAT(0x8a9a48)], stoneM = FLAT(0x8f897e);
  const n = Math.round(r * 12);
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.28, d = r * (.25 + rnd() * .62), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (i % 3 === 0) { const st = part(new THREE.DodecahedronGeometry(.025 + rnd() * .035), stoneM, x, .135, z, rnd(), rnd(), rnd()); st.scale.y = .6; g.add(st); }
    else for (let k = 0; k < 3; k++) g.add(part(G3.cone(.012, .07 + rnd() * .05, 3), tuftM[(i + k) % 3], x + (rnd() - .5) * .04, .16, z + (rnd() - .5) * .04, (rnd() - .5) * .6, 0, (rnd() - .5) * .6));
  }
  for (let i = 0; i < Math.round(r * 3); i++) { const a = rnd() * 6.28, d = r * (.3 + rnd() * .55); g.add(part(G3.sph(.012, 6, 4), M(i % 2 ? 0xf2efe4 : 0xe8c84a), Math.cos(a) * d, .14, Math.sin(a) * d)); }
  return g;
}
function horse(look, coat, cloth) {
  // a horse with weight to it: deep chest, rounded quarters, an arched neck and a stride
  const g = new THREE.Group();
  const c = M(coat, { roughness: .55 }), dark = M(new THREE.Color(coat).multiplyScalar(.28).getHex(), { roughness: .8, map: leatherTex() }), hoof = M(0x2a2420, { roughness: .5 });
  const shade = M(new THREE.Color(coat).multiplyScalar(.82).getHex(), { roughness: .6 });
  const lea = LEATHER();
  const barrel = part(G3.cap(.22, .5, 10), c, 0, .98, 0, Math.PI / 2); barrel.scale.set(1, 1.08, 1); g.add(barrel);
  const chest = part(G3.sph(.25, 16, 12), c, 0, 1.0, .34); chest.scale.set(.95, 1.05, .9); g.add(chest);
  const rump = part(G3.sph(.26, 16, 12), c, 0, 1.02, -.36); rump.scale.set(1, 1, .95); g.add(rump);
  for (const s of [-1, 1]) { const sh = part(G3.sph(.13, 12, 10), shade, s * .14, .98, .4); sh.scale.set(.6, 1.3, 1); g.add(sh); const hq = part(G3.sph(.16, 12, 10), shade, s * .15, .95, -.42); hq.scale.set(.6, 1.2, 1.1); g.add(hq); }
  // neck: an arch of tapering segments, crest and mane
  const neckPts = [[0, 1.08, .42], [0, 1.27, .6], [0, 1.43, .74], [0, 1.53, .82]];
  for (let k = 0; k < 3; k++) g.add(limb(neckPts[k], neckPts[k + 1], .14 - k * .025, c, .12 - k * .025));
  { // the mane: a soft ridge along the crest with locks falling to one side
    const crest = [[0, 1.2, .4], [0, 1.39, .56], [0, 1.53, .7], [0, 1.63, .8]].map(v => new THREE.Vector3(...v));
    const mg = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crest), 12, .035, 6), dark); mg.scale.set(.7, 1, 1); g.add(mg);
    for (let k = 0; k < 8; k++) { const t = k / 7, y = 1.22 + t * .38, z = .41 + t * .37; g.add(limb([.01, y, z], [.07, y - .12, z - .02], .014 + (k % 2) * .004, dark, .006)); }
  }
  // head: skull, tapering face, soft muzzle, nostrils, ears and a forelock
  const head = new THREE.Group(); head.position.set(0, 1.56, .86); head.rotation.x = 2.15; g.add(head);
  const sk = part(G3.sph(.085, 12, 10), c, 0, 0, 0); sk.scale.set(1, 1, 1.05); head.add(sk);
  head.add(part(G3.cyl(.07, .05, .26, 10), c, 0, .13, .01));
  const muz = part(G3.sph(.058, 10, 8), c, 0, .27, .02); muz.scale.set(1, .85, 1.05); head.add(muz);
  for (const s of [-1, 1]) {
    head.add(part(G3.sph(.012, 6, 5), M(0x1a1412), s * .03, .3, .045));
    head.add(part(G3.sph(.014, 8, 6), M(0x1a1210, { roughness: .2 }), s * .072, .04, .03));
    head.add(part(G3.cone(.024, .1, 5), c, s * .045, -.05, -.07, -2.3, 0, s * .2));
  }
  head.add(part(G3.box(.05, .07, .025), dark, 0, -.04, .07, -.6));
  // bridle and reins
  head.add(part(G3.tor(.06, .006), lea, 0, .2, .01, Math.PI / 2)); head.add(part(G3.tor(.08, .006), lea, 0, .02, .0, Math.PI / 2 - .3));
  for (const s of [-1, 1]) g.add(limb([s * .05, 1.5, 1.08], [s * .1, 1.32, .5], .006, lea));
  // legs in a walking stride: thick forearm and gaskin, slim cannon, fetlock, hoof
  const leg = (x, z, front, sw) => {
    const top = [x, .88, z], knee = front ? [x, .52, z + sw * .12] : [x, .6, z - .08 + sw * .08], ank = front ? [x, .2, z + sw * .2] : [x, .24, z + sw * .14];
    g.add(limb(top, knee, front ? .07 : .085, c, front ? .045 : .05));
    g.add(limb(knee, ank, .04, c, .035));
    g.add(part(G3.sph(.042, 8, 6), c, ...ank));
    const foot = [ank[0], .05, ank[2] + (front ? .04 : .02)];
    g.add(limb(ank, [foot[0], .09, foot[2]], .035, dark));
    g.add(part(G3.cyl(.045, .058, .08, 10), hoof, foot[0], .045, foot[2]));
  };
  leg(-.12, .36, 1, 1); leg(.12, .36, 1, -.6); leg(-.13, -.38, 0, -.6); leg(.13, -.38, 0, 1);
  // tail: a flowing fall of hair
  { const pts = [[0, 1.12, -.6], [0, 1.02, -.75], [.03, .78, -.82], [-.02, .5, -.78]].map(v => new THREE.Vector3(...v));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, .045, 6), dark));
    for (let k = 0; k < 4; k++) g.add(limb([0, .9, -.8], [(k - 1.5) * .03, .42 + k * .02, -.75 - k * .01], .016, dark)); }
  if (look.barded && look.elvish) {
    // Elven barding: a gilded chanfron and crinet, a long caparison in the colours of Lórien
    g.add(part(G3.box(.1, .3, .05), ELVGOLD(), 0, 1.5, .98, 1.1));
    g.add(part(G3.cone(.03, .14, 5), ELVGOLD(), 0, 1.66, .82, -.4));
    g.add(part(G3.box(.03, .32, .1), ELVGOLD(), 0, 1.3, .64, .65));
    const cap = part(G3.cyl(.29, .33, .34, 14, true), TEXM(skirtTex(cloth, 0xb8975c), { side: THREE.DoubleSide }), 0, .84, -.04); cap.scale.set(.92, 1, 1.7); g.add(cap);
  } else if (look.barded) { const b = part(G3.cap(.24, .5, 8), M(0x7a838c, { metalness: .6, roughness: .35 }), 0, 1.0, .05, Math.PI / 2); b.scale.set(1.05, 1, .9); g.add(b); }
  const cl = part(G3.cyl(.27, .27, .5, 16, true, -Math.PI * .5, Math.PI), TEXM(skirtTex(cloth, 0xd8c8a0), { side: THREE.DoubleSide, roughness: .9 }), 0, 1.0, -.02, Math.PI / 2, 0, 0); cl.scale.set(1.05, 1, 1.02); g.add(cl);
  const seat = part(G3.sph(.18, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), lea, 0, 1.16, -.02); seat.scale.set(1, .35, 1.25); g.add(seat);
  g.add(part(G3.box(.1, .09, .06), lea, 0, 1.24, .2)); g.add(part(G3.box(.2, .05, .05), lea, 0, 1.2, -.24));
  for (const s2 of [-1, 1]) { g.add(limb([s2 * .23, 1.12, .02], [s2 * .25, .78, .04], .007, lea)); g.add(part(G3.tor(.035, .008), M(0x8a8478, { metalness: .7, roughness: .4 }), s2 * .25, .74, .04, 0, Math.PI / 2, 0)); }
  g.add(part(G3.tor(.235, .015), lea, 0, .98, .16, 0, 0, 0));
  return g;
}
function warg() {
  // a lean, long-snouted warg with a ridge of rough fur, low head and a heavy tail
  const g = new THREE.Group(); const f = M(0x4a4038, { map: leatherTex(), roughness: .95 }), d = M(0x2c2621, { map: leatherTex(), roughness: 1 }), tooth = M(0xe9e1cc), fur = FLAT(0x3a322c);
  const body = part(G3.cap(.22, .5, 10), f, 0, .78, -.05, Math.PI / 2 - .12); body.scale.set(.9, 1, 1); g.add(body);
  put(g, part(G3.sph(.28, 14, 10), d, 0, .88, .3)).scale.set(.95, 1, 1.1);
  const neck = limb([0, .92, .38], [0, .86, .62], .15, d); g.add(neck);
  const head = new THREE.Group(); head.position.set(0, .86, .7); head.rotation.x = .18; g.add(head);
  const sk = part(G3.sph(.15, 14, 10), f, 0, 0, 0); sk.scale.set(.95, .85, 1.1); head.add(sk);
  const snout = part(G3.cyl(.06, .1, .28, 10), f, 0, -.04, .2, Math.PI / 2); snout.scale.set(1, 1, .8); head.add(snout);
  head.add(part(G3.box(.13, .04, .22), d, 0, -.1, .18, .14));
  head.add(part(G3.sph(.03, 8, 6), M(0x141010), 0, -.02, .34));
  for (const s of [-1, 1]) {
    head.add(part(G3.cone(.045, .14, 4), d, s * .08, .13, -.04, -.3, 0, s * -.25));
    for (let k = 0; k < 3; k++) head.add(part(G3.cone(.01, .045, 4), tooth, s * (.035 - k * .008), -.075, .26 - k * .04, Math.PI));
    head.add(part(G3.sph(.018, 8, 6), M(0xd8a62a, { emissive: 0x6a4000 }), s * .065, .04, .13));
  }
  for (let i = 0; i < 9; i++) g.add(part(G3.cone(.045, .16, 4), fur, 0, 1.1 - i * .035, .42 - i * .11, -.5, 0, 0));
  for (let i = 0; i < 10; i++) { const a = (i / 10 - .5) * 2.4; g.add(part(G3.cone(.04, .14, 4), fur, Math.sin(a) * .26, .86, .36 + Math.cos(a) * .06, .2, 0, -Math.sin(a) * 1.2)); }
  // legs in a prowling stride, with shoulders, elbows and hocks that join up, and heavy clawed paws
  for (const [x, z, fr, sw] of [[-.14, .34, 1, 1], [.14, .34, 1, -.7], [-.14, -.36, 0, -.7], [.14, -.36, 0, 1]]) {
    const top = [x, .82, z], knee = fr ? [x * 1.05, .45, z + .05 + sw * .07] : [x * 1.05, .5, z - .16 + sw * .05], foot = [x, .08, z + sw * .12 + (fr ? .06 : -.02)];
    put(g, part(G3.sph(fr ? .11 : .13, 10, 8), f, x * .9, .84, z)).scale.set(.8, 1.1, 1.1);
    g.add(limb(top, knee, fr ? .09 : .1, f, .065));
    g.add(part(G3.sph(.066, 8, 6), f, ...knee));
    g.add(limb(knee, foot, .06, f, .045));
    put(g, part(G3.sph(.062, 8, 6), d, foot[0], .05, foot[2] + .04)).scale.set(1, .6, 1.4);
    for (let k = -1; k <= 1; k++) g.add(part(G3.cone(.012, .05, 4), M(0xd8cfb8), foot[0] + k * .03, .03, foot[2] + .12, Math.PI / 2));
  }
  g.add(limb([0, .86, -.55], [0, .66, -.85], .07, d)); g.add(limb([0, .66, -.85], [0, .5, -1.0], .05, fur));
  return g;
}
/* rough, layered bear fur: dark strands over a warm base, tinted by the material colour */
const furTex = () => ctex('fur', 128, 128, (x, w, h) => {
  x.fillStyle = '#cfcfcf'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
    const px = rnd() * w, py = rnd() * h, l = 4 + rnd() * 9, a = Math.PI / 2 + (rnd() - .5) * .7, v = rnd();
    x.strokeStyle = v > .55 ? `rgba(255,245,230,${.1 + rnd() * .22})` : `rgba(0,0,0,${.12 + rnd() * .3})`; x.lineWidth = .8 + rnd() * 1.3;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * .5 + (rnd() - .5) * 3, py + Math.sin(a) * l * .5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
}, [3, 3]);
/* A great bear (Beorn or Grimbeorn in Bear form): a heavy body with a shoulder hump, a broad head with a
   paler muzzle and bared teeth, thick legs on clawed paws, and tufts of shaggy fur along back, flanks and belly. */
function bear(look) {
  const g = new THREE.Group(), dark = look.style === 'beorn';
  const col = dark ? 0x3b2c21 : 0x6a4a2e, fur = M(col, { map: furTex(), roughness: .97 }), deep = M(dark ? 0x261c15 : 0x4a321e, { map: furTex(), roughness: 1 });
  const tuft = FLAT(dark ? 0x2e231a : 0x573c24), muzzle = M(dark ? 0x7a5f48 : 0x9a7a58, { map: leatherTex(), roughness: .9 });
  const black = M(0x120e0c, { roughness: .35 }), ivory = M(0xe8dfc8, { roughness: .4 }), gum = M(0x6e2a2a, { roughness: .6 });
  // torso: chest, shoulder hump, barrel and rump
  put(g, part(G3.sph(.5, 16, 12), fur, 0, 1.0, -.1)).scale.set(1.02, .92, 1.55);
  put(g, part(G3.sph(.44, 16, 12), fur, 0, 1.18, .38)).scale.set(1.08, 1, 1.05);
  put(g, part(G3.sph(.42, 16, 12), deep, 0, 1.0, -.62)).scale.set(1.05, 1, 1.0);
  put(g, part(G3.sph(.38, 14, 10), deep, 0, .78, .25)).scale.set(1.05, .9, 1.1);
  // neck and head, carried low and forward, jaws a little open
  g.add(limb([0, 1.16, .62], [0, 1.02, .95], .27, fur));
  const head = new THREE.Group(); head.position.set(0, .98, 1.08); head.rotation.x = .12; g.add(head);
  put(head, part(G3.sph(.26, 16, 12), fur, 0, 0, 0)).scale.set(1.05, .9, 1.0);
  put(head, part(G3.sph(.18, 12, 9), fur, 0, -.04, .14)).scale.set(1.15, .85, 1);
  const sn = part(G3.cyl(.1, .15, .26, 12), muzzle, 0, -.06, .3, Math.PI / 2); sn.scale.set(1, 1, .82); head.add(sn);
  put(head, part(G3.sph(.065, 10, 8), black, 0, -.03, .44)).scale.set(1.2, .8, .9);
  const jaw = part(G3.box(.16, .05, .2), muzzle, 0, -.17, .3, -.28); head.add(jaw);
  head.add(part(G3.box(.12, .02, .16), gum, 0, -.135, .3, -.14));
  for (const s of [-1, 1]) {
    put(head, part(G3.sph(.075, 10, 8), deep, s * .17, .19, -.02)).scale.set(1, 1, .5);
    put(head, part(G3.sph(.04, 8, 6), muzzle, s * .17, .19, .01)).scale.set(1, 1, .4);
    head.add(part(G3.sph(.028, 8, 6), M(0x2a1508, { roughness: .15, emissive: dark ? 0x3a1400 : 0x000000 }), s * .11, .06, .2));
    head.add(part(G3.cone(.016, .07, 5), ivory, s * .065, -.12, .4, Math.PI));
    head.add(part(G3.cone(.014, .06, 5), ivory, s * .06, -.17, .38, 0));
  }
  // legs: thick upper limbs, heavy forearms, broad paws with curved claws
  for (const [x, z, fr] of [[-.33, .52, 1], [.33, .52, 1], [-.33, -.66, 0], [.33, -.66, 0]]) {
    const top = [x, fr ? 1.02 : .98, z], knee = fr ? [x * 1.06, .5, z - .05] : [x * 1.06, .56, z + .16], foot = [x * 1.02, .12, z + (fr ? .12 : -.04)];
    put(g, part(G3.sph(fr ? .25 : .29, 12, 10), fr ? fur : deep, x * .9, fr ? .9 : .9, z)).scale.set(.85, 1.25, 1.1);
    g.add(limb(top, knee, fr ? .19 : .21, fr ? fur : deep));
    put(g, part(G3.sph(.17, 10, 8), deep, ...knee)).scale.set(1, 1, 1.15);
    g.add(limb(knee, foot, .15, deep));
    for (let k = 0; k < 5; k++) g.add(part(G3.cone(.05, .16, 5), tuft, knee[0] + (k - 2) * .05, knee[1] - .02, knee[2] + (fr ? -.15 : -.1), -2.4, 0, 0));
    put(g, part(G3.sph(.17, 12, 9), deep, foot[0], .07, foot[2] + .06)).scale.set(1.05, .55, 1.35);
    for (let k = -2; k <= 2; k++) g.add(part(G3.cone(.018, .1, 5), ivory, foot[0] + k * .05, .06, foot[2] + .26, Math.PI / 2 - .5));
  }
  // shaggy tufts over the back, the flanks and hanging under the belly; a stub of a tail
  for (let i = 0; i < 12; i++) g.add(part(G3.cone(.07, .22, 5), tuft, (i % 2 ? .06 : -.06), 1.5 - Math.abs(i - 3) * .03 - (i > 3 ? (i - 3) * .03 : 0), .55 - i * .13, -1.2, 0, 0));
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) g.add(part(G3.cone(.06, .2, 5), tuft, s * (.48 + (i % 3) * .02), 1.05 - (i % 3) * .12, .5 - i * .14, -.4, 0, s * -1.25));
  for (let i = 0; i < 9; i++) g.add(part(G3.cone(.055, .18, 5), tuft, -.24 + (i % 5) * .12, .52, .35 - Math.floor(i / 2) * .2, Math.PI, 0, 0));
  for (let i = 0; i < 10; i++) { const a = (i / 10 - .5) * 2.6; g.add(part(G3.cone(.06, .2, 5), tuft, Math.sin(a) * .3, 1.0 + Math.cos(a) * .05, .82, .6, 0, -Math.sin(a) * 1.3)); }
  g.add(part(G3.cone(.08, .16, 6), deep, 0, 1.08, -1.05, -2.2, 0, 0));
  g.scale.setScalar(look.size || 1);
  return g;
}
function feather(len, w, th = .012) {
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(w, len * .35, w * .35, len); sh.quadraticCurveTo(-w * .35, len * .65, -w * .15, len * .3); sh.quadraticCurveTo(-w * .2, len * .1, 0, 0);
  return slab(sh, th, .003);
}
function eagle(size) {
  // a Great Eagle on a crag: layered breast feathers, raised wings with fanned primaries, a hooked golden beak
  const g = new THREE.Group(); g.scale.setScalar(size);
  const dark = M(0x3e2a1a, { map: leatherTex(), roughness: .85 }), mid = M(0x6a4a2c, { map: leatherTex(), roughness: .85 }), light = M(0x8f6a40, { map: leatherTex(), roughness: .85 }), tip = M(0x261a10, { roughness: .9 });
  const headM = M(0xd2b27a, { map: leatherTex(), roughness: .8 }), beakM = M(0xe0a52a, { roughness: .4 }), claw = M(0x1d1a18, { roughness: .4 });
  const rockM = M(0x8a847a, { map: leatherTex(), roughness: .95, flatShading: true });
  const rock = part(new THREE.DodecahedronGeometry(.48, 0), rockM, 0, .3, 0, .3, .5, .1); rock.scale.set(1.2, .7, 1); g.add(rock);
  g.add(part(new THREE.DodecahedronGeometry(.22, 0), rockM, .36, .18, .25, .2, 1, .4));
  // body and breast
  const body = part(G3.sph(.4, 16, 12), dark, 0, 1.28, -.02, -.25); body.scale.set(.85, 1.4, .85); g.add(body);
  const breast = part(G3.sph(.32, 14, 10), light, 0, 1.25, .2, -.2); breast.scale.set(.95, 1.25, .8); g.add(breast);
  for (let r = 0; r < 6; r++) for (let c = -2; c <= 2; c++) { if (Math.abs(c) === 2 && r > 3) continue; const f = part(feather(.17, .06, .008), r % 2 ? mid : light, c * .08 + (r % 2) * .04, 1.62 - r * .12, .47 - r * .02 - Math.abs(c) * .05, -.15, c * .3, Math.PI); g.add(f); }
  // head, brow and hooked beak
  const head = new THREE.Group(); head.position.set(0, 1.95, .24); g.add(head);
  const hs = part(G3.sph(.21, 16, 12), headM, 0, 0, 0); hs.scale.set(.9, .95, 1.1); head.add(hs);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; head.add(part(feather(.14, .05, .008), headM, Math.sin(a) * .15, -.14, Math.cos(a) * .12 - .04, Math.PI - .5 * Math.cos(a), a, 0)); }
  const bk = new THREE.Shape(); bk.moveTo(0, .06); bk.quadraticCurveTo(.16, .07, .2, -.02); bk.quadraticCurveTo(.2, -.09, .16, -.1); bk.quadraticCurveTo(.15, -.04, .1, -.03); bk.lineTo(0, -.04); bk.closePath();
  head.add(part(slab(bk, .08, .015), beakM, 0, -.02, .12, 0, -Math.PI / 2, 0));
  head.add(part(G3.box(.13, .03, .09), headM, 0, .07, .12, .2));
  for (const s of [-1, 1]) { head.add(part(G3.sph(.03, 10, 8), M(0xc98a1a, { roughness: .2, emissive: 0x2a1500 }), s * .1, .03, .12)); head.add(part(G3.sph(.016, 8, 6), M(0x0e0a06), s * .113, .03, .135)); }
  // wings: arm bones covered by rows of coverts, secondaries hanging below, primaries fanned at the tip
  for (const s of [-1, 1]) {
    const wing = new THREE.Group(); wing.position.set(s * .3, 1.58, -.08); wing.rotation.set(-.2, s * -.35, s * .55); g.add(wing);
    const W = new THREE.Group(); if (s < 0) W.rotation.y = Math.PI; wing.add(W);
    W.add(limb([0, 0, 0], [.6, .1, 0], .09, dark)); W.add(limb([.6, .1, 0], [1.15, .26, 0], .07, dark));
    for (let i = 0; i < 9; i++) W.add(part(feather(.62 - Math.abs(i - 4) * .02, .14), i % 2 ? mid : dark, .28 + i * .1, .1 + i * .02, -.02, 0, 0, Math.PI + .08 - i * .02));
    for (let i = 0; i < 8; i++) W.add(part(feather(.3, .11), i % 2 ? light : mid, .2 + i * .12, .16 + i * .02, .025, 0, 0, Math.PI + .1));
    for (let i = 0; i < 7; i++) W.add(part(feather(.17, .08), light, .15 + i * .14, .2 + i * .02, .045, 0, 0, Math.PI + .1));
    for (let i = 0; i < 7; i++) { const ang = -.35 + i * .2; const f = part(feather(.95 - i * .04, .13), i < 2 ? dark : tip, 1.12, .26, -.01 - i * .006, 0, 0, -(Math.PI / 2) + ang); W.add(f); }
  }
  // tail fan
  for (let i = -3; i <= 3; i++) g.add(part(feather(.62, .12), i % 2 ? dark : mid, i * .05, 1.0, -.38, -.6 - Math.PI / 2 + Math.PI, i * .12, 0)) ;
  // legs: feathered thighs, scaled yellow shins, talons gripping the rock
  for (const s of [-1, 1]) {
    const th = part(G3.sph(.12, 10, 8), mid, s * .15, .88, .05); th.scale.set(.8, 1.2, .9); g.add(th);
    g.add(limb([s * .15, .78, .07], [s * .17, .56, .12], .045, beakM));
    for (let k = -1; k <= 1; k++) { g.add(limb([s * .17, .56, .12], [s * .17 + k * .06, .52, .24], .018, beakM)); g.add(part(G3.cone(.016, .07, 6), claw, s * .17 + k * .06, .5, .27, Math.PI / 2 + .6)); }
    g.add(part(G3.cone(.016, .06, 6), claw, s * .17, .52, .04, -Math.PI / 2 - .5));
  }
  return g;
}
function crebain() {
  const g = new THREE.Group(); const k = M(0x141317, { roughness: .6 });
  g.add(part(new THREE.DodecahedronGeometry(.25), FLAT(0x6f685e), 0, .2, 0));
  g.add(part(G3.cyl(.015, .015, 1.1, 4), M(0x2a2420), 0, .7, 0));
  [[0, 1.2, 0], [-.35, .9, .2], [.32, 1.0, -.2], [.1, .65, .35], [-.2, 1.35, -.25]].forEach(([x, y, z], i) => {
    const bird = new THREE.Group(); bird.position.set(x, y, z); bird.rotation.y = i * 1.3; g.add(bird);
    const bo = part(G3.sph(.075, 8, 6), k); bo.scale.set(.8, .8, 1.5); bird.add(bo);
    bird.add(part(G3.sph(.045, 8, 6), k, 0, .03, .1));
    bird.add(part(G3.cone(.015, .06, 4), M(0x3a3a3a), 0, .03, .16, Math.PI / 2));
    for (const s of [-1, 1]) { const wi = part(G3.box(.26, .015, .1), k, s * .14, .03, 0, 0, 0, s * (.3 + i * .1)); bird.add(wi); }
  });
  return g;
}

/* an armoured Isengard troll on a large base */
function troll(og, shield, cave) {
  const g = new THREE.Group(); g.scale.setScalar(1.15);
  const skin = M(cave ? 0x7c8279 : 0x6e6b56, { map: leatherTex(), roughness: .88 }), dark = DARKMETAL(), lea = LEATHER();
  for (const s of [-1, 1]) {
    g.add(limb([s * .22, .95, 0], [s * .26, .5, .05], .16, skin));
    g.add(limb([s * .26, .5, .05], [s * .26, .14, 0], .14, skin));
    g.add(part(G3.box(.3, .12, .42), cave ? skin : dark, s * .26, .06, .06));
    if (!cave) g.add(part(G3.cyl(.17, .15, .22, 8), dark, s * .26, .48, .05));
    else for (let i = -1; i <= 1; i++) g.add(part(G3.cone(.03, .08, 4), M(0x3a3530), s * .26 + i * .09, .05, .28, Math.PI / 2));
  }
  g.add(part(G3.cyl(.36, .3, .4, 10), M(0x3a2a20, { roughness: 1 }), 0, 1.0, 0));
  const chest = part(G3.cap(.42, .35, 10), skin, 0, 1.45, .02); chest.scale.set(1.15, 1, .85); chest.rotation.x = .2; g.add(chest);
  if (!cave) {
    const plate = part(G3.cap(.4, .25, 10), dark, 0, 1.5, .1); plate.scale.set(1.1, 1, .6); plate.rotation.x = .2; g.add(plate);
    const hm = handMark(3.2); hm.position.set(0, 1.55, .37); hm.rotation.x = -.2; g.add(hm);
    for (const s of [-1, 1]) { g.add(part(G3.sph(.2, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), dark, s * .46, 1.78, .05)); for (let i = 0; i < 3; i++) g.add(part(G3.cone(.035, .16, 5), dark, s * (.42 + i * .05), 1.95 - i * .03, -.05 + i * .06, 0, 0, -s * .5)); }
    for (let i = 0; i < 6; i++) g.add(part(G3.sph(.018, 6, 5), dark, -.3 + i * .12, 1.33, .33));
  } else {
    // a bare, warty hide, a great belly and the iron collar it was chained by
    const bellyM = part(G3.sph(.36, 12, 10), M(0x8d9086, { map: leatherTex(), roughness: .9 }), 0, 1.3, .2); bellyM.scale.set(1.15, 1, .8); g.add(bellyM);
    for (let i = 0; i < 14; i++) g.add(part(G3.sph(.03 + (i % 3) * .012, 6, 5), skin, Math.sin(i * 2.1) * .4, 1.4 + Math.cos(i * 1.3) * .35, .2 + Math.abs(Math.cos(i)) * .15));
    g.add(part(G3.tor(.2, .045), dark, 0, 1.88, .25, Math.PI / 2 - .3));
  }
  g.add(part(G3.box(.32, .45, .03), M(0x3a2a20, { map: leatherTex(), roughness: 1 }), 0, .72, .3, -.1));
  g.add(part(G3.tor(.36, .035), lea, 0, 1.12, 0, Math.PI / 2));
  const head = new THREE.Group(); head.position.set(0, 2.0, .34); g.add(head);
  head.add(part(G3.sph(.17, 12, 10), skin, 0, 0, 0)); head.add(part(G3.box(.24, .11, .18), skin, 0, -.09, .09)); head.add(part(G3.box(.22, .04, .06), skin, 0, .07, .14, .2)); head.add(part(G3.cone(.035, .08, 4), skin, 0, .0, .19, Math.PI / 2));
  if (!cave) head.add(part(G3.sph(.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), dark, 0, .03, -.01));
  else for (const s of [-1, 1]) head.add(part(G3.cone(.05, .14, 5), skin, s * .16, .04, -.02, 0, 0, -s * 1.2));
  for (const s of [-1, 1]) { head.add(part(G3.cone(.02, .08, 4), M(0xe9e1cc), s * .07, -.08, .17)); head.add(part(G3.sph(.02, 6, 5), M(0xd8a62a, { emissive: 0x4a2a00 }), s * .06, .02, .15)); }
  // arms
  g.add(limb([.48, 1.72, .05], [.62, 1.2, .2], .13, skin)); g.add(limb([.62, 1.2, .2], [.6, .85, .5], .12, skin));
  g.add(limb([-.48, 1.72, .05], [-.6, 1.25, .2], .13, skin)); g.add(limb([-.6, 1.25, .2], [-.48, .95, .5], .12, skin));
  // weapon
  const w = new THREE.Group(); w.position.set(.6, .82, .55); w.rotation.x = .5; g.add(w);
  if (og.spear) { w.add(part(G3.cyl(.035, .035, 2.6, 6), M(0x5a4130), 0, .7, 0)); const t = part(G3.cone(.1, .4, 4), dark, 0, 2.1, 0); t.scale.z = .4; w.add(t); }
  else if (og.hammer) { w.add(part(G3.cyl(.045, .045, 1.5, 6), M(0x4a3626), 0, .55, 0)); w.add(part(G3.box(.5, .3, .3), M(0x6a655c, { roughness: .9, flatShading: true }), 0, 1.3, 0)); w.add(part(G3.box(.54, .06, .34), dark, 0, 1.3, 0)); }
  else if (cave) {
    // the troll chain: a manacle on the wrist and heavy links swinging to the ground
    w.add(part(G3.tor(.11, .04), dark, 0, 0, 0, Math.PI / 2));
    for (let i = 0; i < 9; i++) w.add(part(G3.tor(.06, .02), dark, Math.sin(i * .5) * .1, -.12 - i * .1, .05 * i, i % 2 ? Math.PI / 2 : 0, i % 2 ? 0 : Math.PI / 2, 0));
  }
  else { w.add(part(G3.cyl(.04, .04, .3, 6), lea, 0, 0, 0)); w.add(part(G3.box(.16, 1.1, .04), dark, 0, .7, 0)); w.add(part(G3.box(.3, .06, .1), dark, 0, .15, 0)); }
  if (shield) {
    const sh = new THREE.Group(); sh.position.set(-.55, 1.1, .55); sh.rotation.y = .2; g.add(sh);
    sh.add(part(G3.box(.7, 1.0, .06), M(0x1d1a18), 0, 0, 0)); const h2 = handMark(4.5); h2.position.set(0, .05, .04); sh.add(h2);
    for (const y of [-.45, .45]) sh.add(part(G3.box(.72, .05, .08), dark, 0, y, 0));
  }
  if (og.drum) {
    const d = part(G3.cyl(.32, .32, .4, 16), M(0x6a4a2c), 0, 1.15, .55, Math.PI / 2); g.add(d);
    g.add(part(G3.cyl(.33, .33, .03, 16), M(0xd8c8a8), 0, 1.15, .76, Math.PI / 2));
    g.add(limb([-.48, .95, .5], [-.2, 1.1, .8], .02, M(0x5a4130)));
  }
  return g;
}

/* ===== Depths of Moria ===== */
/* the Balrog: a shape of smoke and smouldering rock, a sword of flame and a many-thonged whip */
function balrog() {
  const g = new THREE.Group();
  const rock = M(0x1c1714, { map: leatherTex(), roughness: .95, flatShading: true });
  const char = M(0x2a1d16, { roughness: 1, flatShading: true });
  const vein = M(0xff7a1e, { emissive: 0xff4a00, emissiveIntensity: 1.1, roughness: .6 });
  const ember = M(0xffc46a, { emissive: 0xff9a2a, emissiveIntensity: 1.4 });
  const horn = M(0x2b2420, { roughness: .6 });
  const smoke = M(0x0d0b0a, { transparent: true, opacity: .82, roughness: 1, side: THREE.DoubleSide });
  // legs: long, backward-bent, hoofed with claws
  for (const s of [-1, 1]) {
    g.add(limb([s * .32, 1.35, -.05], [s * .42, .8, .3], .2, rock, .16));
    g.add(limb([s * .42, .8, .3], [s * .38, .35, -.12], .15, rock, .12));
    g.add(limb([s * .38, .35, -.12], [s * .38, .06, .08], .11, rock, .08));
    for (let i = -1; i <= 1; i++) g.add(part(G3.cone(.04, .16, 4), horn, s * .38 + i * .07, .05, .2, Math.PI / 2));
    g.add(limb([s * .42, .8, .32], [s * .4, .55, .1], .03, vein));
  }
  // hips, torso and the glowing seams between the plates of its hide
  { const hip = part(G3.sph(.36, 14, 10), rock, 0, 1.4, -.05); hip.scale.set(1.25, .8, .9); g.add(hip); }
  const torso = part(G3.cap(.42, .55, 10), rock, 0, 1.95, .02, .12); torso.scale.set(1.25, 1, .85); g.add(torso);
  // the glowing seams between the plates of its hide, running every which way
  for (let i = 0; i < 11; i++) { const y = 1.62 + (i * .61 % 1) * .7, xx = Math.sin(i * 2.7) * .3; g.add(part(G3.box(.16 + (i % 3) * .07, .016, .03), vein, xx, y, .37 - Math.abs(xx) * .35, .12, -xx * .8, (i * 1.37 % 1.6) - .8)); }
  // shoulders and head: a bull-like skull, long horns, ember eyes and a fiery mane
  for (const s of [-1, 1]) g.add(part(G3.sph(.27, 12, 10), rock, s * .58, 2.38, -.02));
  const head = new THREE.Group(); head.position.set(0, 2.72, .2); g.add(head);
  const skull = part(G3.sph(.24, 14, 10), rock, 0, 0, 0); skull.scale.set(1, .85, 1.2); head.add(skull);
  head.add(part(G3.box(.22, .12, .3), rock, 0, -.1, .2, .25)); head.add(part(G3.box(.28, .06, .2), rock, 0, .08, .16, -.3));
  head.add(part(G3.box(.18, .04, .12), M(0x5a1a08, { emissive: 0x9a2a00, emissiveIntensity: .8 }), 0, -.17, .26, .2));
  for (const s of [-1, 1]) {
    head.add(limb([s * .15, .1, 0], [s * .42, .3, -.12], .055, horn, .04));
    head.add(limb([s * .42, .3, -.12], [s * .55, .56, .04], .04, horn, .012));
    head.add(part(G3.box(.08, .022, .03), ember, s * .085, .03, .25, 0, 0, s * .35));
    head.add(part(G3.cone(.022, .1, 4), M(0xe0d4b8), s * .06, -.2, .32, Math.PI));
  }
  for (let i = 0; i < 13; i++) { const a = (i / 12 - .5) * 2.6; const f = part(G3.cone(.07 + (i % 2) * .02, .5 + (i % 3) * .2, 5), i % 3 ? vein : ember, Math.sin(a) * .2, .2 + Math.cos(a) * .08, -.16 - Math.cos(a) * .12, -1.1 + (i % 2) * .2, 0, a * .55); head.add(f); }
  // wings of shadow
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(.5, .6, 1.2, 1.1, 1.7, .9); sh.lineTo(1.45, .55); sh.lineTo(1.6, .2); sh.lineTo(1.25, .05); sh.lineTo(1.35, -.35); sh.lineTo(.95, -.25); sh.lineTo(.9, -.7); sh.lineTo(.5, -.35); sh.closePath();
    const wing = new THREE.Mesh(new THREE.ShapeGeometry(sh, 8), smoke); wing.position.set(s * .35, 2.35, -.3); wing.rotation.set(-.2, s > 0 ? -.55 : Math.PI + .55, 0); g.add(wing);
    g.add(limb([s * .35, 2.35, -.3], [s * 1.25, 3.15, -.95], .04, rock, .015));
  }
  // right arm: the sword of flame
  g.add(limb([.62, 2.35, 0], [.86, 1.8, .22], .15, rock, .12)); g.add(limb([.86, 1.8, .22], [.8, 1.4, .58], .13, rock, .1));
  const sw = new THREE.Group(); sw.position.set(.8, 1.4, .62); sw.rotation.set(-.55, 0, -.15); g.add(sw);
  sw.add(part(G3.cyl(.045, .045, .34, 6), char, 0, 0, 0)); sw.add(part(G3.box(.42, .07, .1), char, 0, .19, 0));
  const blade = new THREE.Shape(); blade.moveTo(-.09, 0); blade.lineTo(-.12, .9); blade.quadraticCurveTo(-.06, 1.45, .06, 1.7); blade.lineTo(.1, 1.1); blade.lineTo(.09, 0); blade.closePath();
  const bl = new THREE.Mesh(slab(blade, .03, .004), M(0x3a2418, { emissive: 0xff5a10, emissiveIntensity: .9, metalness: .4, roughness: .5 })); bl.position.set(0, .22, -.015); sw.add(bl);
  for (let i = 0; i < 6; i++) sw.add(part(G3.cone(.05, .32, 5), i % 2 ? vein : ember, (i % 2 ? .05 : -.05), .45 + i * .22, .02));
  // left arm: the whip, its thongs trailing to the ground
  g.add(limb([-.62, 2.35, 0], [-.92, 1.85, .2], .15, rock, .12)); g.add(limb([-.92, 1.85, .2], [-1.0, 1.4, .45], .13, rock, .1));
  g.add(part(G3.cyl(.05, .05, .3, 6), char, -1.0, 1.32, .5, .4));
  for (let k = 0; k < 3; k++) {
    const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector3(-1.0 - t * (.4 + k * .15) + Math.sin(t * 5 + k) * .12, 1.2 - t * 1.12, .55 + t * (.5 - k * .25))); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, .018 - k * .003, 5), k ? vein : M(0x3a2216, { emissive: 0xc2410a, emissiveIntensity: .8 })));
  }
  // smouldering ground at its feet
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .3; g.add(part(G3.box(.3 + (i % 3) * .1, .012, .03), vein, Math.sin(a) * .55, .01, Math.cos(a) * .55, 0, a + (i % 2) * .6, 0)); }
  return g;
}
/* the Watcher: a bulk of slick hide rising from a black pool, ringed by grasping tentacles */
function watcher() {
  const g = new THREE.Group();
  const hide = M(0x34402f, { map: leatherTex(), roughness: .35, metalness: .1 });
  const belly = M(0x6e6a4c, { roughness: .4 });
  const pool = M(0x0c1214, { roughness: .05, metalness: .3 });
  const eye = M(0xe2d27a, { emissive: 0x9a7a10, emissiveIntensity: 1 });
  g.add(part(G3.cyl(1.0, 1.05, .04, 24), pool, 0, .03, 0));
  const bulk = part(G3.sph(.55, 16, 12, 0, Math.PI * 2, 0, Math.PI / 1.7), hide, 0, .05, -.1); bulk.scale.set(1.25, 1.05, 1.1); g.add(bulk);
  for (const s of [-1, 1]) { g.add(part(G3.sph(.08, 10, 8), eye, s * .22, .5, .32)); g.add(part(G3.sph(.04, 8, 6), M(0x111111), s * .22, .5, .39)); }
  g.add(part(G3.box(.5, .05, .1), belly, 0, .32, .45, .2));
  const tent = (a, len, h, curl, r) => {
    const pts = [], bx = Math.sin(a), bz = Math.cos(a);
    for (let i = 0; i <= 12; i++) { const t = i / 12, out = .5 + t * len * .55, up = Math.sin(t * Math.PI * .85) * h; pts.push(new THREE.Vector3(bx * out + Math.cos(a) * Math.sin(t * curl) * .25, .08 + up, bz * out - Math.sin(a) * Math.sin(t * curl) * .25)); }
    const c = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(c, 20, r, 6);
    const p = geo.attributes.position, seg = 21;
    for (let i = 0; i < p.count; i++) { const ring = Math.floor(i / 7), k = 1 - ring / seg * .85; const cp = c.getPointAt(Math.min(1, ring / (seg - 1))); p.setXYZ(i, cp.x + (p.getX(i) - cp.x) * k, cp.y + (p.getY(i) - cp.y) * k, cp.z + (p.getZ(i) - cp.z) * k); }
    geo.computeVertexNormals(); return new THREE.Mesh(geo, hide);
  };
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .2; g.add(tent(a, .9 + (i % 3) * .3, .5 + (i % 4) * .35, 3 + i, .085)); }
  g.add(tent(.1, 1.2, 1.4, 5, .1)); g.add(tent(-.5, 1.1, 1.2, 6, .09));
  return g;
}
/* Dragons: a great winged wyrm (the Dragon, wings only when it can Fly), a wingless Cave Drake, and Smaug the Golden.
   Built along +z (head forward), about 5.4 units from tail tip to snout before scaling to the base. */
function dragonFig(style, r, wings) {
  const P = { dragon: { hide: 0x3c4a2e, belly: 0x9a8a5a, horn: 0xd8ccae, eye: 0xffc23a },
              drake:  { hide: 0x4a4038, belly: 0x8a7a62, horn: 0xcfc4a8, eye: 0xff8a2a },
              smaug:  { hide: 0x7a2416, belly: 0xc89a48, horn: 0x2a201a, eye: 0xffd24a } }[style] || {};
  const g = new THREE.Group(), k = r * 2.4 / 5.4;
  const hide = M(P.hide, { map: leatherTex(), roughness: .55, metalness: style === 'smaug' ? .25 : .05 });
  const belly = M(P.belly, { roughness: .6, metalness: style === 'smaug' ? .3 : 0 });
  const horn = M(P.horn, { roughness: .45 });
  const eye = M(P.eye, { emissive: P.eye, emissiveIntensity: 1.2 });
  const mouth = M(0x5a1206, { emissive: style === 'drake' ? 0x000000 : 0xb3360c, emissiveIntensity: .7 });
  const membrane = M(style === 'smaug' ? 0x8a3a22 : style === 'dragon' ? 0x55603e : 0x4a4038, { roughness: .8, side: THREE.DoubleSide, transparent: true, opacity: .93 });
  const tube = (pts, r0, r1, mat) => {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg = 18, geo = new THREE.TubeGeometry(c, seg, r0, 8);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const ring = Math.floor(i / 9), t = Math.min(1, ring / seg), cp = c.getPointAt(t), f = (r0 + (r1 - r0) * t) / r0; pos.setXYZ(i, cp.x + (pos.getX(i) - cp.x) * f, cp.y + (pos.getY(i) - cp.y) * f, cp.z + (pos.getZ(i) - cp.z) * f); }
    geo.computeVertexNormals(); return new THREE.Mesh(geo, mat);
  };
  const lowSlung = style === 'drake' ? -.25 : 0;
  // body and belly
  const torso = part(G3.sph(.62, 16, 12), hide, 0, 1.05 + lowSlung, 0); torso.scale.set(1.05, .85, 1.75); g.add(torso);
  const under = part(G3.sph(.55, 14, 10), belly, 0, .92 + lowSlung, .1); under.scale.set(.9, .7, 1.55); g.add(under);
  // neck and head
  const neckEnd = style === 'drake' ? [0, 1.2, 1.85] : [0, 2.05, 1.75];
  g.add(tube([[0, 1.2 + lowSlung, .8], [0, 1.6 + lowSlung * .5, 1.2], [0, neckEnd[1] - .1, neckEnd[2] - .2], neckEnd], .3, .17, hide));
  const head = new THREE.Group(); head.position.set(...neckEnd); head.rotation.x = style === 'drake' ? .1 : .25; g.add(head);
  const skull = part(G3.sph(.24, 14, 10), hide, 0, .02, 0); skull.scale.set(1, .8, 1.2); head.add(skull);
  head.add(part(G3.box(.26, .12, .46), hide, 0, .02, .33));
  head.add(part(G3.box(.22, .07, .42), belly, 0, -.1, .3, .18));
  head.add(part(G3.box(.18, .03, .3), mouth, 0, -.05, .34, .1));
  for (const s of [-1, 1]) {
    head.add(part(G3.sph(.035, 8, 6), eye, s * .12, .1, .2));
    head.add(limb([s * .1, .12, -.12], [s * .2, .25, -.5], .045, horn, .012));
    if (style !== 'drake') head.add(limb([s * .16, .02, -.1], [s * .3, .08, -.34], .03, horn, .008));
    for (let i = 0; i < 3; i++) head.add(part(G3.cone(.015, .07, 4), M(0xeee6d2), s * .08, -.09, .5 - i * .1, Math.PI));
  }
  // spines down neck, back and tail
  for (let i = 0; i < 14; i++) { const t = i / 13, z = 1.45 - t * 3.2, y = (i < 4 ? 1.9 - t * 2.2 : 1.6 - (t - .3) * 1.6) + lowSlung; g.add(part(G3.cone(.06 - t * .03, .22 - t * .1, 4), horn, 0, Math.max(.45, y), z, -.35)); }
  // tail, sweeping round to one side
  g.add(tube([[0, 1.0 + lowSlung, -.9], [.15, .75 + lowSlung * .5, -1.7], [.6, .35, -2.4], [1.2, .15, -2.75], [1.7, .12, -2.6]], .32, .03, hide));
  g.add(part(G3.cone(.1, .25, 4), horn, 1.78, .12, -2.58, 0, 0, -Math.PI / 2));
  // four legs with claws
  for (const [s, z, fore] of [[-1, .7, 1], [1, .7, 1], [-1, -.65, 0], [1, -.65, 0]]) {
    const hx = s * .52, hy = 1.0 + lowSlung, kx = s * .78, ky = .55 + lowSlung * .5, fz = z + (fore ? .25 : -.05);
    g.add(limb([hx, hy, z], [kx, ky, z + (fore ? -.12 : .2)], fore ? .17 : .22, hide, .13));
    g.add(limb([kx, ky, z + (fore ? -.12 : .2)], [s * .74, .06, fz], .12, hide, .09));
    for (let i = -1; i <= 1; i++) g.add(part(G3.cone(.035, .16, 4), horn, s * .74 + i * .07, .05, fz + .14, Math.PI / 2));
  }
  // wings: bony arms with a torn membrane between the fingers, half raised
  if (wings) for (const s of [-1, 1]) {
    const root = [s * .4, 1.55 + lowSlung, .45], elbow = [s * 1.25, 2.5, .05], tip = [s * 2.35, 2.75, -.55];
    g.add(limb(root, elbow, .07, hide, .05)); g.add(limb(elbow, tip, .05, hide, .02));
    const fingers = [[s * 2.2, 1.7, -1.1], [s * 1.75, 1.35, -1.25], [s * 1.2, 1.25, -1.15]];
    for (const f of fingers) g.add(limb(elbow, f, .03, hide, .012));
    const tri = (a, b, c) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); geo.computeVertexNormals(); return new THREE.Mesh(geo, membrane); };
    const chain = [tip, ...fingers, [s * .5, 1.35 + lowSlung, -.45], root];
    for (let i = 0; i < chain.length - 1; i++) g.add(tri(elbow, chain[i], chain[i + 1]));
  }
  if (style === 'smaug') { // a glint of the hoard's gold and gems stuck in his belly
    const gem = M(0xffe08a, { metalness: .9, roughness: .2, emissive: 0x4a3000 });
    for (let i = 0; i < 14; i++) g.add(part(G3.sph(.035, 6, 5), gem, Math.sin(i * 2.4) * .4, .62 + (i % 4) * .05, -.4 + (i * .37 % 1.2)));
  }
  g.scale.setScalar(k);
  return g;
}
/* the Dweller in the Dark: a pale, long-limbed thing that clings to the walls of the deep */
function dweller() {
  const g = new THREE.Group();
  const skin = M(0xb8b2a2, { roughness: .45 }), dark = M(0x3a3630, { roughness: .6 }), eye = M(0xd8f0ff, { emissive: 0x6aa8d0, emissiveIntensity: 1 });
  const body = part(G3.sph(.4, 14, 10), skin, 0, .75, -.1); body.scale.set(.9, .7, 1.3); g.add(body);
  const head = part(G3.sph(.2, 12, 10), skin, 0, .95, .45); head.scale.set(1, .8, 1.1); g.add(head);
  for (const s of [-1, 1]) { g.add(part(G3.sph(.045, 8, 6), eye, s * .09, 1.0, .62)); g.add(part(G3.sph(.03, 8, 6), eye, s * .05, 1.07, .6)); }
  g.add(part(G3.box(.16, .03, .05), dark, 0, .87, .64));
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const z = .35 - i * .32, kx = s * (.75 + (i % 2) * .1), ky = 1.25 - i * .06;
    g.add(limb([s * .25, .8, z], [kx, ky, z + .1], .05, skin, .04));
    g.add(limb([kx, ky, z + .1], [s * (1.05 + i * .04), .04, z + .25 - i * .1], .04, skin, .015));
  }
  return g;
}
const RIV = /rivendell|gilgalad|elrond|erestor|glorfindel|arwen|lindir|cirdan|rivStormcaller/i;
/* Bouwt een figuur voor een model in het spel. */
// the cloth of a unit's banner: its own (look.banner, per army where there is one), else that of its people
function bannerKindOf(m) {
  const look = (window.WT_U ? window.WT_U(m) : UNITS[m.uid]).look || {}, style = look.style || '';
  if (look.banner) return BANNERS[look.banner + armyKeyOf(m)] ? look.banner + armyKeyOf(m) : look.banner;
  if (m.side === 'good') return look.kind === 'elf' ? (RIV.test(style) ? 'rivendell' : 'lorien') : /rohan/.test(style) ? 'rohan' : /dolAmroth/.test(style) ? 'dolamroth' : 'gondor';
  return look.kind === 'uruk' ? 'uruk' : /dun/.test(style) ? 'dunland' : look.kind === 'goblin' ? 'moria' : 'orc';
}
function buildFigure(m) {
  const u = window.WT_U ? window.WT_U(m) : UNITS[m.uid], look = u.look, team = m.side === 'good' ? 0x2a5aa8 : 0x9c2a1e;
  const g = new THREE.Group();
  const r = m.r;
  // a unit with a sculpted file (figs/*.js) uses it even without a code look (noModel units with a GLB)
  if (!look && !(window.FigModel && FigModel.applies(m))) {   // a unit whose model is not linked yet (noModel): a plain base with the same selection ring
    g.add(base(r, team));
    const ring = new THREE.Mesh(new THREE.RingGeometry(r + .07, r + .2, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring); g.userData.ring = ring; g.userData.body = g; return g;
  }   // a unit whose model is not linked yet (noModel): a plain base
  if (window.FigModel && FigModel.aboard(m)) return FigModel.buildAboard(m, r);
  if (window.FigModel && FigModel.applies(m)) return FigModel.build(m, r, team);   // sculpted model, when loaded
  if (m.on == null) g.add(base(r, team));   // a model riding a War Beast stands in its Howdah, not on a base
  const body = new THREE.Group(); body.position.y = .13; g.add(body);
  const gear = {}, og = m.gear;
  let st, opts = { styleName: look.style };
  switch (look.kind) {
    case 'man': st = STYLES[look.style]; if (look.style === 'dunland') { opts.scale = 1.04; opts.wide = .94; } if (look.style === 'gorulf') { opts.scale = 1.06; opts.wide = 1.12; } if (look.style === 'thrydan') { opts.scale = 1.1; opts.wide = 1.08; } if (look.style === 'frida') opts.wide = .92; break;
    case 'elf': st = STYLES[look.style] || STYLES.elf; if (/galadriel|celeborn/.test(look.style || '')) opts.wide = .92; if (look.style === 'sentinel') opts.wide = .94; break;
    case 'dwarf': st = STYLES.dwarf; opts.scale = .76; opts.wide = 1.32; break;
    case 'hobbit': st = look.style === 'rohan' ? STYLES.hobbitRohan : look.style === 'bilbo' ? STYLES.bilbo : STYLES.hobbitGondor; opts.scale = .68; break;
    case 'wizard': st = { skin: 0xdcc0a0, robe: look.robe, legs: look.robe, body: look.robe, tabard: look.robe, hair: 0xeeeeea, helm: 'none', beard: look.tall ? .2 : .17, longHair: 1, sash: look.tall ? 0x9a948a : 0xcfc9b8, cape: look.tall ? 0xdedbd2 : 0xe2dfd6, lining: look.tall ? 0x9a948a : 0xcfc9b8 }; opts.scale = look.tall ? 1.06 : 1; break;
    case 'orc': st = look.style === 'captain' ? STYLES.orcCaptain : look.style === 'shaman' ? STYLES.orcShaman : STYLES[look.style] || STYLES.orcWarrior; opts.scale = .88; opts.wide = .95; break;
    case 'goblin': st = STYLES[{ captain: 'goblinCaptain', shaman: 'goblinShaman', blackshieldDrummer: 'blackshield' }[look.style] || look.style] || STYLES.goblin; opts.scale = .8; opts.wide = .9; break;
    case 'uruk': st = { captain: STYLES.urukCaptain, vrasku: STYLES.vrasku, shaman: STYLES.urukShaman, feral: STYLES.feral, lurtz: STYLES.lurtz, ugluk: STYLES.ugluk, mauhur: STYLES.mauhur, drummer: STYLES.urukDrummer }[look.style] || STYLES[look.style] || STYLES.urukScout; opts.scale = look.style === 'lurtz' ? 1.1 : 1.06; opts.wide = 1.2; break;
  }
  if (st && st.figScale) { opts.scale = st.figScale; opts.wide = st.figWide || 1; }
  if (look.style === 'bilbo' && og.mithril) st = Object.assign({}, st, { body: 'metal', tabard: 0x8a2e24 }); // the Mithril Coat under his waistcoat
  if (og.sting) gear.elvish = 1;
  gear.pose = m.id;
  if (look.kind === 'wizard') gear.staff = look.staff;
  const mel = u.melee.type;
  if (u.melee.anduril || u.melee.glamdring || u.melee.narsil) { gear.sword = 1; gear.gold = 1; }
  else if (mel === 'twin') gear.twin = 1;
  else if (look.style === 'gorulf') gear.dualAxe = 1;
  else if (look.style === 'feral' || look.style === 'mauhur') { gear.blade = 1; gear.bigBlade = 1; gear.dualBlade = 1; }
  else if (/^(beorn|grimbeorn|beorning)$/.test(look.style || '') && look.kind === 'man') { if (mel === '2h') gear.greatAxe = 1; else if (og.missile === 'greatbow') gear.beltAxe = 1; else { gear.bigAxe = 1; gear.beltAxe = 1; } }
  else if (mel === '2h' || og.twoH || (mel === 'hah' && /dunlendingChief|thrydan/.test(look.style || ''))) { gear.twoH = 1; gear.orcish = look.kind === 'uruk' || look.kind === 'orc' || look.kind === 'goblin'; }
  else if (look.kind === 'dwarf') gear.axe = 1;
  else if (look.style === 'dunlandChief' || (look.style === 'captain' && look.kind === 'orc')) gear.axe = 1;
  else if (look.style === 'dunland') gear.club = 1;
  else if (m.drumOf != null && m.crewRole !== 'bearer') gear.club = 1;
  else if (look.kind === 'orc' || look.kind === 'uruk' || look.kind === 'goblin') { gear.blade = 1; gear.bigBlade = look.kind === 'uruk'; }
  else if (u.melee.unarmed) { }
  else if (look.style === 'orophin') gear.twin = 1;
  else if (look.kind !== 'wizard') gear.sword = 1;
  if (look.kind === 'elf') { gear.elvish = 1; gear.gilded = st.body === 'elfgold'; gear.bowCol = 0xb89a6a; gear.fletch = 0xd8d2c0; }
  if (og.pike) gear.pike = 1;
  if (st && st.scimitar && gear.sword) { delete gear.sword; gear.scimitar = 1; }
  if (look.style === 'dunland' || look.style === 'dunlandChief') gear.crude = 1;
  if (og.spear || og.lance) { delete gear.sword; delete gear.blade; delete gear.club; gear.spear = 1; }
  if (og.missile === 'crossbow') gear.crossbow = 1;
  else if (og.missile && MISSILES[og.missile].bow) { gear.bow = 1; if (look.kind === 'orc' || look.kind === 'uruk' || look.kind === 'goblin') { gear.bowCol = 0x3a2a1e; gear.fletch = 0x2a2420; } }
  if (og.missile === 'tspear') gear.tspear = 1;
  if (og.brand) { gear.brand = 1; delete gear.sword; delete gear.blade; delete gear.club; }
  if (og.horn) gear.horn = 1;
  if (og.missile === 'whip') gear.whip = 1;
  if (og.banner) {
    gear.banner = 1;
    gear.bannerKind = bannerKindOf(m);
  }
  if (og.shield || (u.shieldBase && !m.noShield)) gear.shield = look.shield || { gondor: 'gondor', gondorCaptain: 'gondor', rohan: 'rohan', rohanCaptain: 'rohan', rohanLord: 'rohan', dolAmroth: 'dolamroth', dolAmrothCaptain: 'dolamroth', dolAmrothLord: 'dolamroth', frida: 'round', numenor: 'gondor', numenorCaptain: 'gondor', elendil: 'gondor', isildur: 'gondor' }[look.style]
    || (look.kind === 'elf' ? (RIV.test(look.style || '') ? 'rivendell' : 'lorien') : look.kind === 'goblin' ? (/blackshield/.test(look.style || '') ? 'blackshield' : 'moria') : look.kind === 'orc' ? 'orc' : look.kind === 'uruk' ? 'uruk' : look.kind === 'hobbit' ? (look.style === 'rohan' ? 'rohan' : 'gondor') : 'plain');
  if (og.lightShield) gear.shield = 'light';
  if (look.gear) { Object.assign(gear, look.gear); if (look.gear.noBlade) { delete gear.blade; delete gear.sword; delete gear.club; delete gear.axe; } }

  if (FIGS[look.kind]) body.add(FIGS[look.kind](m, look, og, gear));
  else if (look.kind === 'eagle') body.add(eagle(look.size));
  else if (look.kind === 'crebain') body.add(crebain());
  else if (look.kind === 'troll') body.add(troll(og, !m.noShield && look.style !== 'cave', look.style === 'cave'));
  else if (look.kind === 'balrog') body.add(balrog());
  else if (look.kind === 'watcher') body.add(watcher());
  else if (look.kind === 'dragon') body.add(dragonFig(look.style, r, look.style === 'smaug' || (look.style === 'dragon' && (m.ux || []).includes('fly'))));
  else if (look.kind === 'dweller') body.add(dweller());
  else if (look.kind === 'bear') body.add(bear(look));
  else {
    const mount = m.mount;
    if (mount) {
      const mk = MOUNTS[mount.key];
      const cloth = m.side === 'good' ? ((st && st.tabard) || 0x2f5d32) : 0x3a2a20;
      const coat = mk.elvish ? [0xe9e6df, 0xcfcac0, 0xb9b2a6][m.id % 3] : null;
      const beast = mk.look === 'warg' ? warg() : BEASTS[mk.look] ? BEASTS[mk.look](mk, m) : horse(mk, coat || (mk.white ? 0xeeece6 : /^(blackNumenor|mouth)/.test(look.style || '') ? [0x141213, 0x1c1918][m.id % 2] : [0x5b3a24, 0x3b2a1e, 0x8a6a48, 0x2a211b][m.id % 4]), cloth);
      body.add(beast);
      if (st && st.barding && BARDING[st.barding]) BARDING[st.barding](beast, st);
      const rider = RIDERS[look.kind] ? RIDERS[look.kind](m, look, gear, true) : humanoid(st, Object.assign({}, opts, { seated: 1 }));
      const seat = beast.userData.seat || [mk.look === 'warg' ? .65 : .78, -.05];
      rider.position.set(0, seat[0], seat[1]); if (seat[2]) rider.scale.multiplyScalar(seat[2]);
      arm(rider, gear); body.add(rider);
      if (m.gob) { // the Warg Marauder: two more Goblins clinging on behind, with Orc bows
        const n = m.gob.sh + m.gob.bows - 1;
        for (let i = 0; i < n; i++) { const g2 = humanoid(st, Object.assign({}, opts, { seated: 1, scale: (opts.scale || 1) * .92 })); g2.position.set(0, .7 - i * .03, -.38 - i * .3); arm(g2, m.gob.sh && i === n - 1 ? { shield: 'moria', blade: 1 } : { bow: 1, bowCol: 0x3a2a1e, fletch: 0x2a2420 }); body.add(g2); }
      }
      if (og.pippin) { const p = humanoid(STYLES.hobbitGondor, { scale: .6, seated: 1 }); p.position.set(0, .86, .3); body.add(p); }
    } else {
      const h = RIDERS[look.kind] ? RIDERS[look.kind](m, look, gear, false) : humanoid(st, opts); arm(h, gear); body.add(h);
      if (u.drum && !(look.gear && look.gear.chestDrum)) { // the Uruk-hai war drum, slung from the shoulders and beaten with a heavy stick
        const hide = M(0xb39f7c, { map: leatherTex(), roughness: .9 }), wood = M(0x3a2618, { roughness: .8 }), iron = DARKMETAL();
        const d = new THREE.Group(); d.position.set(0, .82, .28); h.add(d);
        d.add(part(G3.cyl(.24, .24, .3, 16), wood, 0, 0, 0, Math.PI / 2)); d.add(part(G3.cyl(.25, .25, .02, 16), hide, 0, 0, .16, Math.PI / 2));
        for (const z of [-.1, .1]) d.add(part(G3.tor(.245, .013), iron, 0, 0, z));
        const hand = handMark(2.4); hand.position.set(0, -.05, .175); d.add(hand);
      }
      if (m.drumOf != null && m.crewRole === 'bearer' && UNITS[m.uid].flags.runDrum) {
        const hide = M(0xb9a682, { map: leatherTex(), roughness: .9 }), wood = M(0x3a2618, { roughness: .8 }), iron = DARKMETAL();
        const d = new THREE.Group(); d.position.set(0, .78, -.3); d.rotation.x = .15; h.add(d);
        d.add(part(G3.cyl(.3, .3, .42, 16), wood, 0, 0, 0, Math.PI / 2)); d.add(part(G3.cyl(.31, .31, .02, 16), hide, 0, 0, .22, Math.PI / 2)); d.add(part(G3.cyl(.31, .31, .02, 16), hide, 0, 0, -.22, Math.PI / 2));
        for (const z of [-.15, .15]) d.add(part(G3.tor(.31, .015), iron, 0, 0, z));
        for (const s2 of [-1, 1]) d.add(part(G3.box(.04, .7, .03), M(0x2a1e14), s2 * .16, .1, .3, .3));
      }
    }
  }
  mergeInto(body); mergeInto(g.children[0]);
  const hh = m.height + .1;
  const hit = new THREE.Mesh(G3.cyl(r, r, hh, 12), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = hh / 2; hit.userData.mid = m.id; g.add(hit); g.userData.hit = hit;
  const ring = new THREE.Mesh(new THREE.RingGeometry(r + .07, r + .2, 48),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring); g.userData.ring = ring;
  g.userData.body = body;
  return g;
}
