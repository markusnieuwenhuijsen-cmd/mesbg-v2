/* War Table – sculpted low-poly figures per unit type. */
const MATS = {};
function M(c, o) {
  const k = c + (o ? JSON.stringify(o) : '');
  return MATS[k] || (MATS[k] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .72, metalness: 0, flatShading: false }, o || {})));
}
const FLAT = c => M(c, { flatShading: true, roughness: .8 });
const METAL = () => M(0xb9c1c9, { metalness: .75, roughness: .32 });
const DARKMETAL = () => M(0x3b3735, { metalness: .6, roughness: .42 });
const GOLD = () => M(0xd1aa4c, { metalness: .8, roughness: .3 });
const LEATHER = () => M(0x5a3d27, { roughness: .85 });
function part(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
  o.castShadow = o.receiveShadow = true; return o;
}
const G3 = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  cyl: (t, b, h, s = 12, open = false, ts = 0, tl = Math.PI * 2) => new THREE.CylinderGeometry(t, b, h, s, 1, open, ts, tl),
  sph: (r, w = 14, h = 10, ...rest) => new THREE.SphereGeometry(r, w, h, ...rest),
  cone: (r, h, s = 10) => new THREE.ConeGeometry(r, h, s),
  cap: (r, l, s = 6) => new THREE.CapsuleGeometry(r, l, 4, s * 2),
  tor: (r, t, a = Math.PI * 2) => new THREE.TorusGeometry(r, t, 6, 24, a)
};
/* ledemaat van a naar b */
function limb(a, b, r, mat) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const m = part(G3.cap(r, Math.max(.001, L - r * 2 + .02), 5), mat);
  m.position.copy(A.clone().add(B).multiplyScalar(.5));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}

/* Palet per volk */
const STYLES = {
  gondor:        { skin: 0xd9a582, body: 'metal', tabard: 0x16191e, emblem: 0xf2f0ea, legs: 0x2a2b2e, boots: 0x1d1a18, helm: 'gondor', hair: 0x3b2a1e },
  gondorCaptain: { skin: 0xd9a582, body: 'metal', tabard: 0x16191e, emblem: 0xf2f0ea, legs: 0x2a2b2e, boots: 0x1d1a18, helm: 'gondorCrest', hair: 0x3b2a1e, cape: 0x16191e, pauldron: 1 },
  king:          { skin: 0xd9a582, body: 'metal', tabard: 0x0f1115, emblem: 0xf2f0ea, legs: 0x23252a, boots: 0x1d1a18, helm: 'none', hair: 0x2c2018, cape: 0x101216, crown: 1, beard: .05, pauldron: 1, longHair: 1 },
  rohan:         { skin: 0xdcae86, body: 0x6a5641, tabard: 0x2f5d32, legs: 0x4a3a2a, boots: 0x3a2a1c, helm: 'rohan', hair: 0xc9a25a, longHair: 1 },
  rohanCaptain:  { skin: 0xdcae86, body: 'metal', tabard: 0x2f5d32, legs: 0x4a3a2a, boots: 0x3a2a1c, helm: 'rohanCrest', hair: 0xc9a25a, cape: 0x2f5d32, longHair: 1 },
  rohanLord:     { skin: 0xdcae86, body: 'metal', tabard: 0x23472a, legs: 0x3d3022, boots: 0x3a2a1c, helm: 'rohanCrest', hair: 0xb98d48, cape: 0x23472a, beard: .05, pauldron: 1, longHair: 1 },
  dunland:       { skin: 0xd6a47e, body: 0x5c4630, tabard: 0x6e5236, legs: 0x5d4a36, boots: 0x6b5845, bootFur: 1, helm: 'none', hair: 0x3a2618, fur: 0x8f7a5c, furCollar: 1, beard: .13, longHair: 1, wild: 1, bareArms: 1, woad: 0x2f5a8a, straps: 1 },
  dunlandChief:  { skin: 0xd6a47e, body: 0x4f3b28, tabard: 0x6a2a1e, legs: 0x4e3d2c, boots: 0x6b5845, bootFur: 1, helm: 'horned', hair: 0x2a1c12, fur: 0xa08a68, furCollar: 1, beard: .17, longHair: 1, wild: 1, bareArms: 1, woad: 0x2f5a8a, cape: 0x5a4632, straps: 1, torc: 1 },
  grima:         { skin: 0xdccab2, body: 0x16151a, tabard: 0x16151a, legs: 0x16151a, boots: 0x111111, helm: 'none', hair: 0x0f0e10, robe: 0x17161b, hunch: .22, longHair: 1 },
  orcWarrior:    { skin: 0x6f7a4c, body: 'dark', tabard: 0x4a2a1c, legs: 0x2d261f, boots: 0x1b1714, helm: 'orc', hair: 0x111111, hunch: .34, orc: 1, rags: 0x4a2a1c, bareArms: 1, straps: 1 },
  orcCaptain:    { skin: 0x6f7a4c, body: 'dark', tabard: 0x5a1f17, legs: 0x2d261f, boots: 0x1b1714, helm: 'orcCrest', hair: 0x111111, hunch: .26, orc: 1, pauldron: 1, rags: 0x5a1f17, cape: 0x3a1a12 },
  urukScout:     { skin: 0x3a2820, body: 0x2c231d, tabard: 0x1c1714, legs: 0x1e1915, boots: 0x120f0d, helm: 'uruk', hair: 0x0d0b0a, hunch: .14, orc: 1, bareArms: 1, sleeve: 0x2c231d, straps: 1, plates: 1, handFace: 0 },
  urukCaptain:   { skin: 0x3a2820, body: 'dark', tabard: 0x1c1714, legs: 0x1e1915, boots: 0x120f0d, helm: 'none', hair: 0x0d0b0a, hunch: .1, orc: 1, handFace: 1, longHair: 1, pauldron: 1, plates: 1, bareArms: 1, sleeve: 0x2c231d, cape: 0x1a1512 },
  dolAmroth:     { skin: 0xd9a582, body: 'metal', tabard: 0x2b4f8a, emblem: 0xf2f0ea, legs: 0x26304a, boots: 0x1d1a18, helm: 'swan', hair: 0x2c2018 },
  dolAmrothMan:  { skin: 0xd9a582, body: 'metal', tabard: 0x2b4f8a, legs: 0x26304a, boots: 0x1d1a18, helm: 'swanPlain', hair: 0x2c2018, straps: 1 },
  dolAmrothCaptain: { skin: 0xd9a582, body: 'metal', tabard: 0x2b4f8a, emblem: 0xf2f0ea, legs: 0x26304a, boots: 0x1d1a18, helm: 'swan', hair: 0x2c2018, cape: 0x1f3a6a, pauldron: 1 },
  dolAmrothLord: { skin: 0xd9a582, body: 'metal', tabard: 0x2b4f8a, emblem: 0xf2f0ea, legs: 0x26304a, boots: 0x1d1a18, helm: 'none', hair: 0x1f1712, longHair: 1, cape: 0x1f3a6a, pauldron: 1, circlet: 1 },
  citadel:       { skin: 0xd9a582, body: 'metal', tabard: 0x0f1115, emblem: 0xf2f0ea, legs: 0x1c1d21, boots: 0x141210, helm: 'gondorCrest', hair: 0x3b2a1e, cape: 0x111215, pauldron: 1 },
  twin:          { skin: 0xead0b0, body: 'metal', tabard: 0x4a4060, legs: 0x2e2a3a, boots: 0x2a2228, helm: 'none', hair: 0x1a1410, longHair: 1, elf: 1, cape: 0x3a3450, pauldron: 1, circlet: 1 },
  dunlending:    { skin: 0xd6a47e, body: 0x4e3c2c, tabard: 0x7a3a24, legs: 0x4a3a2a, boots: 0x3a2a1c, helm: 'dunHelm', hair: 0x2a1c12, beard: .1, fur: 0x6b5845, straps: 1, plates: 0 },
  dunlendingChief: { skin: 0xd6a47e, body: 'metal', tabard: 0x6a2a1a, legs: 0x4a3a2a, boots: 0x3a2a1c, helm: 'dunCrest', hair: 0x24180f, beard: .15, fur: 0x7a6650, cape: 0x4e2418, pauldron: 1 },
  frida:         { skin: 0xdcae8a, body: 'metal', tabard: 0x7a2e22, legs: 0x4a3a2a, boots: 0x3a2a1c, helm: 'none', hair: 0xa8642c, longHair: 1, braid: 1, fur: 0x8a7458, cape: 0x5a2a1e },
  gorulf:        { skin: 0xd09a74, body: 'metal', tabard: 0x5a3020, legs: 0x3e3022, boots: 0x2e2419, helm: 'none', hair: 0x2a1c12, beard: .2, bald: 1, fur: 0x5a4a3a, furCollar: 1, bareArms: 1, woad: 0x2f5a8a, straps: 1 },
  thrydan:       { skin: 0xd6a47e, body: 'metal', tabard: 0x4e2a1c, legs: 0x3e3022, boots: 0x2e2419, helm: 'none', hair: 0x1e140c, beard: .17, longHair: 1, fur: 0x8d8a84, furCollar: 1, cape: 0x6e6b66, pauldron: 1 },
  vrasku:        { skin: 0x3a2820, body: 'dark', tabard: 0x1c1714, legs: 0x1e1915, boots: 0x120f0d, helm: 'uruk', hair: 0x0d0b0a, hunch: .1, orc: 1, plates: 1, pauldron: 1, cape: 0x221c18, straps: 1 },
  orcShaman:     { skin: 0x6f7a4c, body: 'dark', tabard: 0x4a3a24, legs: 0x2d261f, boots: 0x1b1714, helm: 'none', hair: 0x111111, hunch: .4, orc: 1, rags: 0x5a4a30, bones: 1, fur: 0x2a241e, furCollar: 1, longHair: 1 },
  urukShaman:    { skin: 0x3a2820, body: 0x2c231d, tabard: 0x2a1d16, legs: 0x1e1915, boots: 0x120f0d, helm: 'none', hair: 0x0d0b0a, hunch: .16, orc: 1, bareArms: 1, sleeve: 0x2c231d, handFace: 1, bones: 1, rags: 0x3a2a1e, longHair: 1 },
  feral:         { skin: 0x3a2820, body: 'skin', tabard: 0x2a1d16, legs: 0x1e1915, boots: 0x120f0d, helm: 'none', hair: 0x0d0b0a, hunch: .2, orc: 1, bareArms: 1, handFace: 1, wild: 1, longHair: 1, straps: 1 },
  elf:           { skin: 0xead0b0, body: 0x4b5a3a, tabard: 0x63704a, legs: 0x3d3a2d, boots: 0x4a3a28, helm: 'none', hair: 0xe8d48e, longHair: 1, elf: 1 },
  dwarf:         { skin: 0xd09b78, body: 'metal', tabard: 0x5b3a26, legs: 0x3a2a1e, boots: 0x2c2016, helm: 'dwarf', hair: 0x7a3d1c, beard: .24, pauldron: 1 },
  hobbitRohan:   { skin: 0xe3b38f, body: 'metal', tabard: 0x2f5d32, legs: 0x5a4632, helm: 'rohan', hair: 0x6b4423, feet: 1 },
  hobbitGondor:  { skin: 0xe3b38f, body: 'metal', tabard: 0x16191e, emblem: 0xf2f0ea, legs: 0x2a2b2e, helm: 'gondor', hair: 0x8a5a2b, feet: 1 }
};

/* the white hand, as a little relief */
function handMark(sc = 1, col = 0xefe9dc) {
  const g = new THREE.Group(), m = M(col, { roughness: .7 }); g.scale.setScalar(sc);
  g.add(part(G3.box(.06, .055, .012), m, 0, 0, 0));
  [-.022, -.007, .008, .023].forEach((x, i) => g.add(part(G3.box(.012, [.045, .055, .052, .04][i], .012), m, x, .045 + [.0, .005, .004, -.002][i], 0)));
  g.add(part(G3.box(.012, .04, .012), m, -.042, .012, 0, 0, 0, .7));
  return g;
}
const BTEX = {};
function bannerTex(kind) {
  if (BTEX[kind]) return BTEX[kind];
  const c = document.createElement('canvas'); c.width = 128; c.height = 192; const x = c.getContext('2d');
  const field = { dolamroth: '#2b4f8a', gondor: '#15181d', rohan: '#2f5d32', uruk: '#18151300', orc: '#5a1f17', dunland: '#6a2a1e' }[kind] || '#333';
  x.fillStyle = kind === 'uruk' ? '#191614' : field; x.fillRect(0, 0, 128, 192);
  x.strokeStyle = kind === 'rohan' ? '#d8b04a' : '#cfc7b2'; x.lineWidth = 4; x.strokeRect(6, 6, 116, 180);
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

function humanoid(st, o = {}) {
  const g = new THREE.Group();
  const skin = M(st.skin), legs = M(st.legs), boots = M(st.boots || 0x2a2018);
  const bodyM = st.body === 'metal' ? METAL() : st.body === 'dark' ? DARKMETAL() : st.body === 'skin' ? M(st.skin) : M(st.body);
  const sc = o.scale || 1, wide = o.wide || 1;
  g.scale.set(sc * wide, sc, sc * wide);
  const seated = o.seated;
  const to = new THREE.Group(); g.add(to);
  if (st.robe) {
    // gewaad als draaivorm
    const pts = [[0, 0], [.27, 0], [.24, .2], [.2, .45], [.17, .7], [.2, .82], [.13, .9], [0, .92]].map(([x, y]) => new THREE.Vector2(x, y));
    to.add(part(new THREE.LatheGeometry(pts, 20), M(st.robe, { roughness: .85 }), 0, 0, 0));
    to.add(part(G3.tor(.17, .025), M(st.sash || 0x8a8070), 0, .55, 0, Math.PI / 2));
  } else {
    // benen en laarzen
    for (const s of [-1, 1]) {
      if (seated) { to.add(limb([s * .09, .46, 0], [s * .2, .3, .18], .065, legs)); to.add(limb([s * .2, .3, .18], [s * .22, .05, .16], .06, boots)); }
      else {
        to.add(limb([s * .085, .45, 0], [s * .095, .14, s * .03], .066, legs));
        to.add(part(G3.cyl(.07, .075, .16), boots, s * .095, .08, s * .03));
        to.add(part(G3.tor(.07, .014), st.bootFur ? M(st.fur || 0x8a7458, { roughness: 1, flatShading: true }) : LEATHER(), s * .095, .16, s * .03, Math.PI / 2));
        if (st.feet) to.add(part(G3.sph(.06, 8, 6), skin, s * .095, .03, .06));
        else to.add(part(G3.box(.1, .05, .16), boots, s * .095, .025, .045));
      }
    }
    // rok en wapenrok
    to.add(part(G3.cyl(.17, .22, .24, 14), M(st.tabard, { roughness: .85 }), 0, .4, 0));
    to.add(part(G3.box(.2, .3, .02), M(st.tabard, { roughness: .85 }), 0, .32, .19, -.08));
    to.add(part(G3.box(.2, .3, .02), M(st.tabard, { roughness: .85 }), 0, .32, -.19, .08));
    if (st.rags) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3; to.add(part(G3.box(.08, .2 + (i % 3) * .05, .015), M(st.rags, { roughness: 1 }), Math.sin(a) * .2, .27, Math.cos(a) * .2, 0, a, 0)); }
    if (st.furCollar) for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .78; to.add(part(G3.box(.13, .22, .02), M(st.fur, { roughness: 1, flatShading: true }), Math.sin(a) * .21, .3, Math.cos(a) * .21, -.08, a, 0)); }
  }
  const up = new THREE.Group(); up.position.y = st.robe ? .4 : .5; up.rotation.x = st.hunch || 0; to.add(up);
  if (!st.robe) {
    const chest = part(G3.cap(.15, .16, 8), bodyM, 0, .2, 0); chest.scale.set(1.15, 1, .85); up.add(chest);
    up.add(part(G3.box(.24, .26, .02), M(st.tabard, { roughness: .85 }), 0, .18, .135));
    if (st.emblem) { up.add(part(G3.cyl(.004, .05, .12, 5), M(st.emblem), 0, .21, .15, -Math.PI / 2 + Math.PI / 2)); up.add(part(G3.sph(.035, 8, 6), M(st.emblem), 0, .26, .148)); }
    if (st.mark) up.add(part(G3.box(.05, .07, .01), M(0xe8e3d6), -.06, .22, .148));
    up.add(part(G3.tor(.16, .022), LEATHER(), 0, .02, 0, Math.PI / 2));
    up.add(part(G3.box(.05, .05, .02), GOLD(), 0, .02, .16));
    up.add(part(G3.box(.07, .07, .05), LEATHER(), .13, -.01, .12, 0, -.4, 0));
    if (st.straps) { for (const sg of [-1, 1]) up.add(part(G3.box(.035, .42, .012), LEATHER(), 0, .2, .14 + .002 * sg, 0, 0, sg * .62)); up.add(part(G3.cyl(.025, .025, .012, 8), METAL(), 0, .2, .152, Math.PI / 2)); }
    if (st.plates) for (const sg of [-1, 1]) up.add(part(G3.box(.12, .16, .03), DARKMETAL(), sg * .07, .23, .14, -.08, 0, 0));
    if (st.fur && !st.furCollar) { const f = part(G3.cyl(.22, .27, .1, 10), M(st.fur, { roughness: 1, flatShading: true }), 0, .36, 0); up.add(f); }
    if (st.furCollar) {
      const fm = M(st.fur, { roughness: 1, flatShading: true });
      const f = part(G3.cyl(.2, .29, .14, 9), fm, 0, .37, -.01); up.add(f);
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; up.add(part(G3.cone(.045, .14, 4), fm, Math.sin(a) * .26, .3, Math.cos(a) * .25, Math.cos(a) * .6 + Math.PI, 0, -Math.sin(a) * .6)); }
    }
    if (st.torc) up.add(part(G3.tor(.08, .014), GOLD(), 0, .43, .02, Math.PI / 2 - .25));
  } else {
    up.add(part(G3.cap(.13, .14, 8), M(st.robe, { roughness: .85 }), 0, .32, 0));
  }
  const hy = st.robe ? .62 : .5;
  // schouders en armen
  for (const s of [-1, 1]) {
    if (st.pauldron) up.add(part(G3.sph(.085, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), st.body === 'dark' ? DARKMETAL() : METAL(), s * .19, .36, 0));
  }
  const armM = st.robe ? M(st.robe, { roughness: .85 }) : st.bareArms ? (st.sleeve ? M(st.sleeve) : skin) : st.orc ? skin : bodyM;
  const foreM = st.bareArms ? skin : armM, handM = st.orc || st.robe || st.bareArms ? skin : LEATHER();
  // right arm (weapon) and left arm (shield/bow)
  up.add(limb([.18, .34, 0], [.26, .16, .1], .058, armM)); up.add(limb([.26, .16, .1], [.27, .05, .24], .052, foreM));
  up.add(part(G3.sph(.047, 8, 6), handM, .27, .04, .27));
  up.add(limb([-.18, .34, 0], [-.25, .18, .08], .058, armM)); up.add(limb([-.25, .18, .08], [-.2, .1, .22], .052, foreM));
  up.add(part(G3.sph(.047, 8, 6), handM, -.19, .09, .25));
  if (st.bareArms && !st.robe) for (const [x, y, z] of [[.265, .11, .17], [-.225, .14, .15]]) up.add(part(G3.cyl(.058, .058, .05, 8), st.woad ? M(st.woad) : LEATHER(), x, y, z, .9));
  // hoofd
  const head = new THREE.Group(); head.position.set(0, hy, (st.hunch || 0) > .2 ? .05 : 0); up.add(head);
  head.add(part(G3.cyl(.05, .055, .08, 8), skin, 0, -.07, 0));
  const skull = part(G3.sph(.11, 16, 12), skin, 0, .04, 0); skull.scale.set(.92, 1.08, 1); head.add(skull);
  head.add(part(G3.cone(.022, .06, 6), skin, 0, .02, .11, Math.PI / 2));
  for (const s of [-1, 1]) head.add(part(G3.sph(.012, 6, 5), M(st.orc ? 0xc9a03a : 0x1a1410), s * .04, .06, .095));
  if (st.orc || st.elf) for (const s of [-1, 1]) head.add(part(G3.cone(.03, st.orc ? .12 : .08, 5), skin, s * .105, .07, -.01, 0, 0, -s * 1.25));
  for (const sg of [-1, 1]) head.add(part(G3.box(.045, .012, .02), M(st.orc ? 0x1a1410 : st.hair), sg * .042, .085, .1, 0, 0, sg * (st.orc ? -.35 : -.12)));
  if (st.orc) head.add(part(G3.box(.08, .025, .03), skin, 0, -.025, .1));
  if (st.orc) for (const sg of [-1, 1]) head.add(part(G3.cone(.008, .03, 4), M(0xe9e1cc), sg * .025, -.005, .115));
  if (st.handFace) { const h = handMark(1.25); h.position.set(.01, .03, .108); h.rotation.z = -.1; head.add(h); }
  if (st.warpaint) head.add(part(G3.box(.2, .025, .01), M(0xe8e3d6), 0, .07, .1));
  if (st.woad) for (const sg of [-1, 1]) for (const dx of [0, .02]) head.add(part(G3.box(.01, .07, .01), M(st.woad), sg * (.055 + dx), .0, .098, 0, sg * .5, 0));
  if (st.paint) head.add(part(G3.box(.16, .02, .01), M(st.paint), 0, .03, .105));
  // haar
  const hair = M(st.hair, { roughness: .9 });
  if ((st.helm === 'none' || st.longHair || st.robe) && !st.bald) {
    const h = part(G3.sph(.118, 14, 10, 0, Math.PI * 2, 0, Math.PI * .55), hair, 0, .05, -.005); h.scale.set(.95, 1.1, 1.05); head.add(h);
    if (st.longHair || st.robe) head.add(part(G3.box(.19, .26, .07), hair, 0, -.08, -.08, .12));
  }
  if (st.wild) for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 1.6 + 2.4; head.add(part(G3.cone(.03, .14, 4), hair, Math.sin(a) * .1, .08 + (i % 2) * .03, Math.cos(a) * .1 - .02, -Math.cos(a) * .9, 0, Math.sin(a) * .9)); }
  if (st.beard) { const b = part(G3.cone(.085, st.beard * 2.3, 10), hair, 0, -.06 - st.beard * .9, .06, Math.PI); b.scale.z = .6; head.add(b); }
  // helmen
  const hm = st.helm;
  if (hm === 'gondor' || hm === 'gondorCrest') {
    head.add(part(G3.cyl(.112, .125, .12, 14), METAL(), 0, .08, 0));
    head.add(part(G3.cone(.115, .2, 14), METAL(), 0, .24, 0));
    head.add(part(G3.box(.02, .07, .02), METAL(), 0, .02, .115));
    for (const s of [-1, 1]) head.add(part(G3.box(.015, .1, .14), METAL(), s * .12, .11, -.02, 0, 0, s * .25));
    if (hm === 'gondorCrest') for (const s of [-1, 1]) head.add(part(G3.box(.012, .14, .1), M(0xf2f0ea), s * .135, .14, -.03, 0, 0, s * .45));
  } else if (hm === 'rohan' || hm === 'rohanCrest') {
    head.add(part(G3.sph(.125, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), METAL(), 0, .05, 0));
    head.add(part(G3.cone(.04, .1, 8), GOLD(), 0, .2, 0));
    head.add(part(G3.box(.16, .025, .02), GOLD(), 0, .07, .118));
    if (hm === 'rohanCrest') head.add(part(G3.box(.025, .1, .3), M(0xeae2cf, { roughness: 1 }), 0, .21, -.08, -.2));
  } else if (hm === 'orc' || hm === 'orcCrest') {
    head.add(part(G3.cone(.135, .22, 7), DARKMETAL(), 0, .14, .01));
    head.add(part(G3.cone(.02, .1, 4), DARKMETAL(), 0, .3, -.02));
    head.add(part(G3.box(.11, .03, .02), M(0x5a2a1c, { metalness: .4, roughness: .6 }), 0, .07, .125));
    for (const sg of [-1, 1]) head.add(part(G3.cone(.018, .07, 4), DARKMETAL(), sg * .1, .12, .06, .3, 0, -sg * .9));
    if (hm === 'orcCrest') head.add(part(G3.box(.025, .14, .22), M(0x5a1f17, { roughness: 1 }), 0, .26, 0));
  } else if (hm === 'uruk') {
    const hl = part(G3.sph(.132, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), DARKMETAL(), 0, .05, -.005); hl.scale.set(1, 1.15, 1.12); head.add(hl);
    head.add(part(G3.box(.02, .07, .25), DARKMETAL(), 0, .19, -.01));
    for (const sg of [-1, 1]) head.add(part(G3.box(.02, .12, .1), DARKMETAL(), sg * .122, .0, .04, 0, 0, sg * .12));
    head.add(part(G3.cyl(.14, .15, .025, 16), DARKMETAL(), 0, .06, -.01));
    const h = handMark(1.35); h.position.set(0, .12, .125); h.rotation.x = -.35; head.add(h);
  } else if (hm === 'dwarf') {
    head.add(part(G3.sph(.128, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), METAL(), 0, .05, 0));
    head.add(part(G3.tor(.125, .018), GOLD(), 0, .06, 0, Math.PI / 2));
    head.add(part(G3.box(.025, .09, .025), METAL(), 0, .03, .12));
  } else if (hm === 'swan' || hm === 'swanPlain') {
    const hl = part(G3.sph(.13, 14, 10, 0, Math.PI * 2, 0, Math.PI / 1.8), METAL(), 0, .05, 0); hl.scale.set(1, 1.05, 1.08); head.add(hl);
    head.add(part(G3.box(.02, .08, .02), METAL(), 0, .01, .125));
    if (hm === 'swan') for (const sg of [-1, 1]) { const w = part(G3.box(.012, .16, .1), M(0xf6f4ee), sg * .13, .17, -.02, -.3, 0, sg * .5); head.add(w); }
    else head.add(part(G3.box(.02, .06, .22), M(0x2b4f8a, { roughness: 1 }), 0, .2, -.02));
  } else if (hm === 'dunHelm' || hm === 'dunCrest') {
    head.add(part(G3.cone(.128, .17, 10), M(0x5e5a55, { metalness: .5, roughness: .5 }), 0, .14, 0));
    head.add(part(G3.box(.02, .08, .02), M(0x5e5a55, { metalness: .5, roughness: .5 }), 0, .02, .122));
    head.add(part(G3.tor(.122, .016), LEATHER(), 0, .07, 0, Math.PI / 2));
    if (hm === 'dunCrest') head.add(part(G3.box(.025, .12, .22), M(0x8a2a1e, { roughness: 1 }), 0, .24, -.02));
  } else if (hm === 'horned') {
    head.add(part(G3.sph(.122, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), M(0x6a5a48, { metalness: .4, roughness: .55 }), 0, .06, 0));
    for (const s of [-1, 1]) head.add(part(G3.cone(.034, .26, 6), M(0xe3d6b8), s * .13, .2, 0, 0, 0, -s * .7));
    head.add(part(G3.tor(.11, .02), LEATHER(), 0, .08, 0, Math.PI / 2));
  }
  if (st.circlet) head.add(part(G3.tor(.112, .01), M(0xe8e6e0, { metalness: .8, roughness: .3 }), 0, .09, 0, Math.PI / 2 - .1));
  if (st.braid) head.add(limb([0, .02, -.1], [.02, -.32, -.14], .03, M(st.hair, { roughness: .9 })));
  if (st.bones) { for (const sg of [-1, 0, 1]) head.add(part(G3.cone(.022, .14 + (sg ? 0 : .05), 5), M(0xe6dcc4), sg * .07, .19, -.02, -.2, 0, -sg * .35)); head.add(part(G3.tor(.11, .015), M(0x6a4a2a), 0, .1, 0, Math.PI / 2)); }
  if (st.crown) head.add(part(G3.cyl(.118, .118, .035, 16, true), M(0xece9e0, { metalness: .7, roughness: .3, side: THREE.DoubleSide }), 0, .12, 0));
  // mantel
  if (st.cape) {
    const c = part(G3.cyl(.2, .34, .78, 16, true, Math.PI * .62, Math.PI * .76), M(st.cape, { side: THREE.DoubleSide, roughness: .9 }), 0, -.02, -.02);
    up.add(c);
  }
  g.userData.to = up; g.userData.headY = hy; g.userData.head = head;
  return g;
}

/* wapens en uitrusting */
function arm(g, gear) {
  const up = g.userData.to;
  const R = [.27, .05, .27], L = [-.2, .1, .26];
  const hand = new THREE.Group(); hand.position.set(...R); up.add(hand);
  const off = new THREE.Group(); off.position.set(...L); up.add(off);
  if (gear.staff) {
    hand.add(part(G3.cyl(.018, .024, 1.35, 6), M(gear.staff, { roughness: .6 }), 0, .2, 0));
    const light = gear.staff !== 0x1c1a18;
    hand.add(part(G3.sph(.05, 10, 8), M(light ? 0xfbf7ea : 0x232227, { emissive: light ? 0xb8b3a0 : 0x000000, emissiveIntensity: .9, metalness: light ? 0 : .6, roughness: .3 }), 0, .9, 0));
  }
  if (gear.sword) {
    const sw = new THREE.Group(); sw.rotation.x = .35; hand.add(sw);
    sw.add(part(G3.box(.04, .56, .012), METAL(), 0, .33, 0));
    sw.add(part(G3.cone(.028, .07, 4), METAL(), 0, .64, 0));
    sw.add(part(G3.box(.17, .025, .035), gear.gold ? GOLD() : METAL(), 0, .05, 0));
    sw.add(part(G3.cyl(.016, .016, .1, 6), LEATHER(), 0, 0, 0));
    sw.add(part(G3.sph(.025, 8, 6), gear.gold ? GOLD() : METAL(), 0, -.06, 0));
  }
  if (gear.axe) {
    const ax = new THREE.Group(); ax.rotation.x = .3; hand.add(ax);
    ax.add(part(G3.cyl(.018, .02, .78, 6), LEATHER(), 0, .22, 0));
    ax.add(part(G3.cyl(.15, .15, .025, 12, false, -.9, 1.8), METAL(), .05, .52, 0, Math.PI / 2, 0, Math.PI / 2));
  }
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
    const sp = new THREE.Group(); sp.rotation.x = .12; hand.add(sp);
    sp.add(part(G3.cyl(.018, .018, 1.95, 6), M(gear.crude ? 0x6b4a2c : 0x6a5038), 0, .6, 0));
    const tip = part(G3.cone(.06, .28, 4), gear.crude ? M(0x5e5a55, { metalness: .4, roughness: .6 }) : METAL(), 0, 1.7, 0); tip.scale.z = .35; sp.add(tip);
    sp.add(part(G3.cyl(.026, .026, .05, 6), LEATHER(), 0, 1.55, 0));
  }
  if (gear.blade) {
    const bl = new THREE.Group(); bl.rotation.set(.3, 0, -.25); hand.add(bl);
    const L = gear.bigBlade ? .58 : .44;
    bl.add(part(G3.box(.075, L, .014), DARKMETAL(), 0, L / 2 + .06, 0));
    bl.add(part(G3.box(.05, .1, .014), DARKMETAL(), .025, L + .04, 0, 0, 0, -.5));
    bl.add(part(G3.box(.12, .025, .035), DARKMETAL(), 0, .06, 0));
    bl.add(part(G3.cyl(.018, .018, .12, 5), LEATHER(), 0, 0, 0));
    if (gear.dualBlade) { const b2 = bl.clone(); b2.rotation.set(.3, 0, .25); off.add(b2); }
  }
  if (gear.brand) {
    hand.add(part(G3.cyl(.022, .026, .52, 6), M(0x4b3522), 0, .2, 0, .2));
    hand.add(part(G3.cone(.07, .22, 7), M(0xffb347, { emissive: 0xff6a00, emissiveIntensity: 1.2, roughness: .4 }), 0, .5, .06, .2));
    hand.add(part(G3.cone(.04, .14, 6), M(0xfff1b0, { emissive: 0xffc04a, emissiveIntensity: 1.4 }), 0, .5, .065, .2));
  }
  if (gear.bow) {
    const bg = new THREE.TorusGeometry(.5, .022, 5, 20, Math.PI * .86); bg.rotateZ(Math.PI / 2 + .22); bg.rotateY(Math.PI / 2);
    off.add(part(bg, M(gear.bowCol || 0x8a5a30, { roughness: .6 }), 0, .12, .05));
    off.add(part(G3.box(.006, .96, .006), M(0xf1ead6), 0, .12, -.07));
    off.add(part(G3.cyl(.03, .03, .1, 6), LEATHER(), 0, .12, .05));
    const q = part(G3.cyl(.065, .055, .46, 8), LEATHER(), .1, .2, -.2, 0, 0, .35); up.add(q);
    for (let i = 0; i < 5; i++) up.add(part(G3.box(.014, .09, .04), M(gear.fletch || 0xe9e3cf), .0 + i * .022, .46, -.2 + (i % 2) * .025, 0, 0, .35));
  }
  if (gear.tspear) for (let k = 0; k < 3; k++) up.add(part(G3.cyl(.011, .011, .72, 4), M(0x6a5038), -.1 + k * .04, .2, -.18, .15, 0, .2));
  if (gear.shield) {
    const t = gear.shield, sh = new THREE.Group(); off.add(sh); sh.position.z = .05;
    if (t === 'gondor') {
      sh.add(part(G3.box(.32, .44, .035), M(0x16191e), 0, 0, 0));
      sh.add(part(G3.box(.34, .025, .04), METAL(), 0, .21, 0));
      sh.add(part(G3.cyl(.004, .05, .14, 5), M(0xf2f0ea), 0, -.02, .02)); sh.add(part(G3.sph(.035, 8, 6), M(0xf2f0ea), 0, .07, .02));
    } else if (t === 'dolamroth') {
      sh.add(part(G3.box(.3, .44, .035), M(0x2b4f8a), 0, 0, 0));
      sh.add(part(G3.box(.32, .025, .04), METAL(), 0, .21, 0)); sh.add(part(G3.box(.32, .025, .04), METAL(), 0, -.21, 0));
      sh.add(part(G3.cone(.05, .14, 3), M(0xf2f0ea), 0, .02, .025, Math.PI / 2, 0, 0)); sh.add(part(G3.box(.12, .03, .01), M(0xf2f0ea), 0, -.07, .022));
    } else if (t === 'uruk') {
      sh.add(part(G3.box(.32, .5, .035), M(0x1d1a18), 0, 0, 0));
      sh.add(part(G3.cyl(.012, .012, .5, 5), DARKMETAL(), -.15, 0, .02)); sh.add(part(G3.cyl(.012, .012, .5, 5), DARKMETAL(), .15, 0, .02));
      const hm = handMark(2.2); hm.position.set(0, .02, .025); sh.add(hm);
    } else {
      const r = t === 'light' ? .2 : t === 'orc' ? .23 : .25, seg = t === 'orc' ? 6 : 20;
      const col = { rohan: 0x2f5d32, orc: 0x2d2420, light: 0x6e5a3a, plain: 0x5a4a3a, round: 0x7a2e22 }[t];
      sh.add(part(G3.cyl(r, r, .035, seg), M(col, { roughness: .8 }), 0, 0, 0, Math.PI / 2));
      sh.add(part(G3.tor(r, .015), t === 'rohan' ? GOLD() : t === 'light' ? LEATHER() : METAL(), 0, 0, .01));
      sh.add(part(G3.sph(.055, 10, 8), t === 'rohan' ? GOLD() : t === 'orc' ? M(0x8a2a1e) : METAL(), 0, 0, .02));
    }
  }
  if (gear.banner) {
    const b = new THREE.Group(); b.position.set(-.12, 0, -.12); up.add(b);
    b.add(part(G3.cyl(.02, .02, 2.5, 6), M(0x5a4130), 0, .75, 0));
    b.add(part(G3.box(.56, .025, .025), M(0x5a4130), -.26, 1.98, 0));
    b.add(part(G3.cone(.04, .12, 6), gear.bannerKind === 'gondor' ? METAL() : gear.bannerKind === 'rohan' ? GOLD() : DARKMETAL(), 0, 2.06, 0));
    const geo = new THREE.PlaneGeometry(.5, .76, 6, 8), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin((x + .25) * 8 + y * 2) * .035); }
    geo.computeVertexNormals();
    b.add(part(geo, new THREE.MeshStandardMaterial({ map: bannerTex(gear.bannerKind), side: THREE.DoubleSide, roughness: .9 }), -.27, 1.6, 0, 0, .25, 0));
  }
  if (gear.horn) { const h = part(G3.cone(.06, .34, 10), M(0xe8dcbc), .22, .05, -.04, 0, 0, 1.3); up.add(h); up.add(part(G3.tor(.05, .012), GOLD(), .1, .08, -.04, 0, Math.PI / 2)); }
}

/* gesculpte basis */
let baseTex = null;
function baseTexture() {
  if (baseTex) return baseTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#4d5f31'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) { const g = 70 + Math.random() * 60; x.fillStyle = `rgb(${g * .7 | 0},${g | 0},${g * .45 | 0})`; x.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(120,95,60,${.3 + Math.random() * .3})`; x.beginPath(); x.arc(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 6, 0, 7); x.fill(); }
  baseTex = new THREE.CanvasTexture(c); baseTex.encoding = THREE.sRGBEncoding; return baseTex;
}
function base(r, team) {
  const g = new THREE.Group();
  g.add(part(G3.cyl(r * .97, r, .12, 40), M(0x2a2622, { roughness: .6 }), 0, .06, 0));
  g.add(part(G3.cyl(r * .93, r * .93, .02, 40), new THREE.MeshStandardMaterial({ map: baseTexture(), roughness: 1 }), 0, .125, 0));
  g.add(part(G3.tor(r * .985, .022), M(team, { roughness: .5 }), 0, .1, 0, Math.PI / 2));
  for (let i = 0; i < Math.round(r * 6); i++) {
    const a = Math.random() * 6.28, d = r * (.35 + Math.random() * .5);
    if (i % 2) g.add(part(G3.cone(.025, .1, 4), FLAT(0x6d7f3a), Math.cos(a) * d, .17, Math.sin(a) * d));
    else g.add(part(new THREE.DodecahedronGeometry(.03 + Math.random() * .03), FLAT(0x8d877c), Math.cos(a) * d, .14, Math.sin(a) * d));
  }
  return g;
}

function horse(look, coat, cloth) {
  const g = new THREE.Group();
  const c = M(coat, { roughness: .6 }), dark = M(0x231a14), hoof = M(0x2a2420);
  const body = part(G3.cap(.21, .62, 8), c, 0, .95, 0, Math.PI / 2); body.scale.set(1, 1, 1.05); g.add(body);
  g.add(part(G3.sph(.24, 12, 10), c, 0, 1.0, .36));
  g.add(limb([0, 1.05, .45], [0, 1.42, .72], .12, c));
  const head = part(G3.cap(.085, .28, 6), c, 0, 1.47, .9, 1.1); g.add(head);
  g.add(part(G3.sph(.075, 8, 6), c, 0, 1.38, 1.06));
  for (const s of [-1, 1]) g.add(part(G3.cone(.03, .1, 5), c, s * .05, 1.62, .78));
  g.add(part(G3.box(.04, .42, .18), dark, 0, 1.33, .62, .65));
  for (const [x, z] of [[-.12, .38], [.12, .38], [-.12, -.38], [.12, -.38]]) {
    g.add(limb([x, .85, z], [x, .45, z + (z > 0 ? .04 : -.04)], .055, c));
    g.add(limb([x, .45, z + (z > 0 ? .04 : -.04)], [x, .1, z], .045, c));
    g.add(part(G3.cyl(.05, .06, .07, 8), hoof, x, .05, z));
  }
  g.add(limb([0, 1.02, -.62], [0, .55, -.78], .05, dark));
  if (look.barded) { const b = part(G3.cap(.24, .5, 8), M(0x7a838c, { metalness: .6, roughness: .35 }), 0, 1.0, .05, Math.PI / 2); b.scale.set(1.05, 1, .9); g.add(b); }
  g.add(part(G3.box(.48, .24, .55), M(cloth, { roughness: .9 }), 0, 1.0, -.02));
  g.add(part(G3.box(.34, .08, .36), LEATHER(), 0, 1.18, -.02));
  return g;
}
function warg() {
  const g = new THREE.Group(); const f = M(0x4a4038, { roughness: .95 }), d = M(0x2c2621, { roughness: 1 }), tooth = M(0xe9e1cc);
  const body = part(G3.cap(.24, .55, 8), f, 0, .8, -.05, Math.PI / 2 - .15); g.add(body);
  g.add(part(G3.sph(.3, 12, 10), d, 0, .92, .34));
  const head = new THREE.Group(); head.position.set(0, .95, .7); g.add(head);
  head.add(part(G3.sph(.18, 12, 10), f, 0, 0, 0));
  head.add(part(G3.box(.16, .12, .26), f, 0, -.04, .2));
  head.add(part(G3.box(.14, .05, .22), d, 0, -.12, .18, .2));
  for (const s of [-1, 1]) { head.add(part(G3.cone(.05, .14, 5), d, s * .1, .16, -.02)); head.add(part(G3.cone(.012, .05, 4), tooth, s * .05, -.1, .3, Math.PI)); head.add(part(G3.sph(.018, 6, 5), M(0xd8a62a, { emissive: 0x6a4000 }), s * .07, .05, .15)); }
  for (let i = 0; i < 6; i++) g.add(part(G3.cone(.05, .14, 4), d, 0, 1.08 - i * .03, .3 - i * .15));
  for (const [x, z] of [[-.15, .36], [.15, .36], [-.15, -.36], [.15, -.36]]) { g.add(limb([x, .75, z], [x, .35, z + .05], .07, f)); g.add(limb([x, .35, z + .05], [x, .06, z], .055, f)); }
  g.add(limb([0, .85, -.6], [0, .6, -.95], .06, f));
  return g;
}
function eagle(size) {
  const g = new THREE.Group(); g.scale.setScalar(size);
  const b = M(0x5a3d24, { roughness: .85 }), l = M(0x7a5634, { roughness: .85 }), w = M(0xefe6d3, { roughness: .8 }), y = M(0xe0a52a, { roughness: .5 });
  g.add(part(new THREE.DodecahedronGeometry(.4), FLAT(0x7d7568), 0, .35, 0));
  const body = part(G3.sph(.45, 14, 12), b, 0, 1.25, 0, -.35); body.scale.set(.95, 1.25, 1); g.add(body);
  g.add(part(G3.sph(.3, 12, 10), l, 0, 1.2, .25));
  g.add(part(G3.sph(.24, 14, 12), w, 0, 1.98, .22));
  const beak = part(G3.cone(.075, .26, 8), y, 0, 1.92, .5, Math.PI / 2 + .45); g.add(beak);
  for (const s of [-1, 1]) g.add(part(G3.sph(.03, 6, 5), M(0x2a1a0a), s * .11, 2.03, .38));
  for (const s of [-1, 1]) {
    const wing = new THREE.Group(); wing.position.set(s * .32, 1.55, -.05); wing.rotation.set(-.15, s * -.25, s * .5); g.add(wing);
    for (let i = 0; i < 6; i++) {
      const L = .8 + i * .12, fe = part(G3.box(L, .035, .22), i < 3 ? b : l, s * (L / 2 + i * .14), .04 * i, -.12 + i * .03, 0, s * (-.15 + i * .05), s * (.05 + i * .06));
      wing.add(fe);
    }
    for (let i = 0; i < 5; i++) wing.add(part(G3.box(.5, .02, .1), M(0x3e2a18), s * (1.4 + i * .16), .25 + i * .06, -.18 + i * .06, 0, 0, s * (.3 + i * .05)));
  }
  for (let i = -2; i <= 2; i++) g.add(part(G3.box(.12, .03, .55), l, i * .07, .95, -.65, .6, i * .15, 0));
  for (const s of [-1, 1]) { g.add(limb([s * .15, .85, .05], [s * .16, .58, .1], .055, y)); for (let k = -1; k <= 1; k++) g.add(part(G3.cone(.018, .09, 4), M(0x222222), s * .16 + k * .035, .54, .17, Math.PI / 2)); }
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
function troll(og, shield) {
  const g = new THREE.Group(); g.scale.setScalar(1.15);
  const skin = M(0x6b6a55, { roughness: .9 }), dark = DARKMETAL(), lea = LEATHER();
  for (const s of [-1, 1]) {
    g.add(limb([s * .22, .95, 0], [s * .26, .5, .05], .16, skin));
    g.add(limb([s * .26, .5, .05], [s * .26, .14, 0], .14, skin));
    g.add(part(G3.box(.3, .12, .42), dark, s * .26, .06, .06));
    g.add(part(G3.cyl(.17, .15, .22, 8), dark, s * .26, .48, .05));
  }
  g.add(part(G3.cyl(.36, .3, .4, 10), M(0x3a2a20, { roughness: 1 }), 0, 1.0, 0));
  const chest = part(G3.cap(.42, .35, 10), skin, 0, 1.45, .02); chest.scale.set(1.15, 1, .85); chest.rotation.x = .2; g.add(chest);
  const plate = part(G3.cap(.4, .25, 10), dark, 0, 1.5, .1); plate.scale.set(1.1, 1, .6); plate.rotation.x = .2; g.add(plate);
  const hm = handMark(3.2); hm.position.set(0, 1.55, .37); hm.rotation.x = -.2; g.add(hm);
  for (const s of [-1, 1]) g.add(part(G3.sph(.2, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), dark, s * .46, 1.78, .05));
  const head = new THREE.Group(); head.position.set(0, 1.92, .28); g.add(head);
  head.add(part(G3.sph(.17, 12, 10), skin, 0, 0, 0)); head.add(part(G3.box(.22, .1, .16), skin, 0, -.08, .08));
  head.add(part(G3.sph(.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), dark, 0, .03, -.01));
  for (const s of [-1, 1]) { head.add(part(G3.cone(.02, .08, 4), M(0xe9e1cc), s * .07, -.08, .17)); head.add(part(G3.sph(.02, 6, 5), M(0xd8a62a, { emissive: 0x4a2a00 }), s * .06, .02, .15)); }
  // arms
  g.add(limb([.48, 1.72, .05], [.62, 1.2, .2], .13, skin)); g.add(limb([.62, 1.2, .2], [.6, .85, .5], .12, skin));
  g.add(limb([-.48, 1.72, .05], [-.6, 1.25, .2], .13, skin)); g.add(limb([-.6, 1.25, .2], [-.48, .95, .5], .12, skin));
  // weapon
  const w = new THREE.Group(); w.position.set(.6, .82, .55); w.rotation.x = .5; g.add(w);
  if (og.spear) { w.add(part(G3.cyl(.035, .035, 2.6, 6), M(0x5a4130), 0, .7, 0)); const t = part(G3.cone(.1, .4, 4), dark, 0, 2.1, 0); t.scale.z = .4; w.add(t); }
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

/* Bouwt een figuur voor een model in het spel. */
function buildFigure(m) {
  const u = UNITS[m.uid], look = u.look, team = m.side === 'good' ? 0x2a5aa8 : 0x9c2a1e;
  const g = new THREE.Group();
  const r = m.r;
  g.add(base(r, team));
  const body = new THREE.Group(); body.position.y = .13; g.add(body);
  const gear = {}, og = m.gear;
  let st, opts = {};
  switch (look.kind) {
    case 'man': st = STYLES[look.style]; if (look.style === 'dunland') { opts.scale = 1.04; opts.wide = .94; } if (look.style === 'gorulf') { opts.scale = 1.06; opts.wide = 1.12; } if (look.style === 'thrydan') { opts.scale = 1.1; opts.wide = 1.08; } if (look.style === 'frida') opts.wide = .92; break;
    case 'elf': st = look.style === 'twin' ? STYLES.twin : STYLES.elf; break;
    case 'dwarf': st = STYLES.dwarf; opts.scale = .76; opts.wide = 1.32; break;
    case 'hobbit': st = look.style === 'rohan' ? STYLES.hobbitRohan : STYLES.hobbitGondor; opts.scale = .68; break;
    case 'wizard': st = { skin: 0xdcc0a0, robe: look.robe, hair: 0xeeeeea, helm: 'none', beard: look.tall ? .17 : .15, longHair: 1, sash: look.tall ? 0x9a948a : 0xcfc9b8 }; opts.scale = look.tall ? 1.06 : 1; break;
    case 'orc': st = look.style === 'captain' ? STYLES.orcCaptain : look.style === 'shaman' ? STYLES.orcShaman : STYLES.orcWarrior; opts.scale = .88; opts.wide = .95; break;
    case 'uruk': st = { captain: STYLES.urukCaptain, vrasku: STYLES.vrasku, shaman: STYLES.urukShaman, feral: STYLES.feral }[look.style] || STYLES.urukScout; opts.scale = 1.06; opts.wide = 1.2; break;
  }
  if (look.kind === 'wizard') gear.staff = look.staff;
  const mel = u.melee.type;
  if (u.melee.anduril || u.melee.glamdring) { gear.sword = 1; gear.gold = 1; }
  else if (mel === 'twin') gear.twin = 1;
  else if (look.style === 'gorulf') gear.dualAxe = 1;
  else if (look.style === 'feral') { gear.blade = 1; gear.bigBlade = 1; gear.dualBlade = 1; }
  else if (mel === '2h' || og.twoH || (mel === 'hah' && /dunlendingChief|thrydan/.test(look.style || ''))) { gear.twoH = 1; gear.orcish = look.kind === 'uruk' || look.kind === 'orc'; }
  else if (look.kind === 'dwarf') gear.axe = 1;
  else if (look.style === 'dunlandChief' || (look.style === 'captain' && look.kind === 'orc')) gear.axe = 1;
  else if (look.style === 'dunland') gear.club = 1;
  else if (look.kind === 'orc' || look.kind === 'uruk') { gear.blade = 1; gear.bigBlade = look.kind === 'uruk'; }
  else if (look.kind !== 'wizard') gear.sword = 1;
  if (look.style === 'dunland' || look.style === 'dunlandChief') gear.crude = 1;
  if (og.spear) { delete gear.sword; delete gear.blade; delete gear.club; gear.spear = 1; }
  if (og.missile === 'crossbow') gear.crossbow = 1;
  else if (og.missile && MISSILES[og.missile].bow) { gear.bow = 1; if (look.kind === 'orc' || look.kind === 'uruk') { gear.bowCol = 0x3a2a1e; gear.fletch = 0x2a2420; } }
  if (og.missile === 'tspear') gear.tspear = 1;
  if (og.brand) { gear.brand = 1; delete gear.sword; delete gear.blade; delete gear.club; }
  if (og.horn) gear.horn = 1;
  if (og.banner) {
    gear.banner = 1;
    gear.bannerKind = m.side === 'good' ? (/rohan/.test(look.style || '') ? 'rohan' : /dolAmroth/.test(look.style || '') ? 'dolamroth' : 'gondor') : look.kind === 'uruk' ? 'uruk' : /dun/.test(look.style || '') ? 'dunland' : 'orc';
  }
  if (og.shield || (u.shieldBase && !m.noShield)) gear.shield = { gondor: 'gondor', gondorCaptain: 'gondor', rohan: 'rohan', rohanCaptain: 'rohan', rohanLord: 'rohan', dolAmroth: 'dolamroth', dolAmrothCaptain: 'dolamroth', dolAmrothLord: 'dolamroth', frida: 'round' }[look.style]
    || (look.kind === 'orc' ? 'orc' : look.kind === 'uruk' ? 'uruk' : look.kind === 'hobbit' ? (look.style === 'rohan' ? 'rohan' : 'gondor') : 'plain');
  if (og.lightShield) gear.shield = 'light';
  if (look.kind === 'elf' && look.style !== 'twin') gear.bow = 1;

  if (look.kind === 'eagle') body.add(eagle(look.size));
  else if (look.kind === 'crebain') body.add(crebain());
  else if (look.kind === 'troll') body.add(troll(og, !m.noShield));
  else {
    const mount = m.mount;
    if (mount) {
      const mk = MOUNTS[mount.key];
      const cloth = m.side === 'good' ? (st.tabard || 0x2f5d32) : 0x3a2a20;
      const beast = mk.look === 'warg' ? warg() : horse(mk, mk.white ? 0xeeece6 : [0x5b3a24, 0x3b2a1e, 0x8a6a48, 0x2a211b][m.id % 4], cloth);
      body.add(beast);
      const rider = humanoid(st, Object.assign({}, opts, { seated: 1 }));
      rider.position.set(0, mk.look === 'warg' ? .65 : .78, -.05);
      arm(rider, gear); body.add(rider);
      if (og.pippin) { const p = humanoid(STYLES.hobbitGondor, { scale: .6, seated: 1 }); p.position.set(0, .86, .3); body.add(p); }
    } else {
      const h = humanoid(st, opts); arm(h, gear); body.add(h);
    }
  }
  const hh = m.height + .1;
  const hit = new THREE.Mesh(G3.cyl(r, r, hh, 12), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = hh / 2; hit.userData.mid = m.id; g.add(hit); g.userData.hit = hit;
  const ring = new THREE.Mesh(new THREE.RingGeometry(r + .07, r + .2, 48),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring); g.userData.ring = ring;
  g.userData.body = body;
  return g;
}
