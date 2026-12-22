/* War Table – figures for the armies of Mordor: the Ringwraiths and the Witch-king, Fell Beasts, the Mouth of Sauron,
   Mordor and Morannon Orcs, Mordor Trolls and the Spectres of the Dead Marshes.
   Loaded after models.js; it fills the hooks there (HELMS, SHIELDS, BANNERS, FIGS, RIDERS, BEASTS, ARMS, STYLES). */
{
const C = (c, o) => M(c, Object.assign({ map: weaveTex(), roughness: .95 }, o || {}));
const HIDE = (c, o) => M(c, Object.assign({ map: leatherTex(), roughness: .7 }, o || {}));
const IRON = () => M(0x45423f, { map: steelTex(), metalness: .72, roughness: .46 });
const BLACKIRON = () => M(0x2a2826, { map: steelTex(), metalness: .7, roughness: .5 });
const RUST = () => M(0x4a3f38, { map: steelTex(), metalness: .62, roughness: .55 });
const GLOW = (c, k = 1) => M(c, { emissive: c, emissiveIntensity: k, roughness: .4 });
const VOID = () => M(0x020202, { roughness: 1 });
/* a tapered tube along a curve: necks, tails, lashes */
function tube(pts, r0, r1, mat, seg = 16) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), geo = new THREE.TubeGeometry(c, seg, r0, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const ring = Math.floor(i / 9), t = Math.min(1, ring / seg), cp = c.getPointAt(t), f = (r0 + (r1 - r0) * t) / r0; pos.setXYZ(i, cp.x + (pos.getX(i) - cp.x) * f, cp.y + (pos.getY(i) - cp.y) * f, cp.z + (pos.getZ(i) - cp.z) * f); }
  geo.computeVertexNormals(); return part(geo, mat);
}
const tri = (a, b, c, mat) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); geo.computeVertexNormals(); return new THREE.Mesh(geo, mat); };
const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/* a ragged hem: strips of torn cloth of uneven length round a circle */
function tatters(grp, r, y, n, mat, len = .14, seed = 1, arc = Math.PI * 2, a0 = 0) {
  for (let i = 0; i < n; i++) {
    const a = a0 + (i + .5) / n * arc, L = len * (.55 + ((i * 7 + seed * 3) % 5) / 6);
    const s = new THREE.Shape(); s.moveTo(-.035, 0); s.lineTo(.035, 0); s.lineTo(.022 + ((i % 3) - 1) * .01, -L); s.lineTo(-.004, -L * .72); s.lineTo(-.024, -L * .95); s.closePath();
    const p = part(slab(s, .008, 0), mat, Math.sin(a) * r, y, Math.cos(a) * r, .12, a, ((i % 2) - .5) * .12);
    grp.add(p);
  }
}

/* ===================== painted devices ===================== */
/* the Lidless Eye: a slit pupil in a burning iris, wreathed in flame */
function eyeOf(x, cx, cy, w, h) {
  const gr = x.createRadialGradient(cx, cy, 2, cx, cy, w);
  gr.addColorStop(0, '#ffd27a'); gr.addColorStop(.35, '#e0661c'); gr.addColorStop(.75, '#9e1d0c'); gr.addColorStop(1, 'rgba(90,10,4,0)');
  x.fillStyle = gr; x.beginPath(); x.moveTo(cx - w, cy); x.quadraticCurveTo(cx, cy - h * 1.25, cx + w, cy); x.quadraticCurveTo(cx, cy + h * 1.25, cx - w, cy); x.fill();
  // flame tongues round the eye
  x.fillStyle = 'rgba(200,60,16,.85)';
  for (let i = 0; i < 9; i++) { const t = (i / 8 - .5) * 2.4, px = cx + Math.sin(t) * w * .95, py = cy - Math.cos(t) * h * .9; x.beginPath(); x.moveTo(px - 4, py + 6); x.quadraticCurveTo(px + Math.sin(t) * 10, py - 14, px + Math.sin(t) * 6 + 2, py - 22); x.quadraticCurveTo(px + 3, py - 6, px + 5, py + 6); x.fill(); }
  x.fillStyle = '#120806'; x.beginPath(); x.ellipse(cx, cy, w * .09, h * .92, 0, 0, 7); x.fill();
}
/* the Moon of Minas Morgul: a pale crescent with a skull-like face */
function morgulMoon(x, cx, cy, r) {
  x.save();
  x.fillStyle = '#cfe0c8'; x.shadowColor = '#9fe0b0'; x.shadowBlur = 14;
  x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.shadowBlur = 0;
  x.fillStyle = '#121414'; x.beginPath(); x.arc(cx + r * .42, cy - r * .1, r * .9, 0, 7); x.fill();
  x.fillStyle = '#1b2420';
  x.beginPath(); x.ellipse(cx - r * .55, cy - r * .2, r * .13, r * .16, 0, 0, 7); x.fill();
  x.beginPath(); x.ellipse(cx - r * .62, cy + r * .35, r * .14, r * .06, 0, 0, 7); x.fill();
  x.restore();
}
BANNERS.mordor = (x, w, h) => {
  x.fillStyle = '#100c0b'; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#7a1a0e'; x.lineWidth = 4; x.strokeRect(6, 6, w - 12, h - 12);
  eyeOf(x, w / 2, h * .46, w * .36, h * .14);
  x.fillStyle = '#6a160c'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(14 + i * 25, h - 8); x.lineTo(26 + i * 25, h - 26); x.lineTo(38 + i * 25, h - 8); x.fill(); }
  grime(x, w, h, 40, .2);
};
BANNERS.mordorMM = (x, w, h) => {
  x.fillStyle = '#0f1312'; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#7fa890'; x.lineWidth = 3; x.strokeRect(7, 7, w - 14, h - 14);
  morgulMoon(x, w / 2, h * .44, w * .3);
  x.fillStyle = '#7fa890'; for (let i = 0; i < 4; i++) x.fillRect(20 + i * 26, h - 34, 10, 22);
  grime(x, w, h, 40, .2);
};
SHIELDS.mordor = sh => {
  // a rough round shield of black boards, a riveted iron rim with spikes and the Red Eye
  const tex = ctex('shield-mordor', 256, 256, (x, w, h) => {
    x.fillStyle = '#17110e'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { x.fillStyle = `rgba(80,60,44,${.15 + rnd() * .2})`; x.fillRect(i * w / 6 + 2, 0, w / 6 - 4, h); }
    eyeOf(x, w / 2, h / 2, w * .34, h * .14); grime(x, w, h, 70, .22);
  });
  const r = .25;
  sh.add(part(G3.cyl(r, r * .96, .03, 9), TEXM(tex, { roughness: .85 }), 0, 0, 0, Math.PI / 2));
  sh.add(part(G3.tor(r, .018), RUST(), 0, 0, .01));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3; sh.add(part(G3.cone(.02, .09, 4), BLACKIRON(), Math.cos(a) * (r + .03), Math.sin(a) * (r + .03), .01, 0, 0, a - Math.PI / 2)); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; sh.add(part(G3.sph(.009, 6, 5), BLACKIRON(), Math.cos(a) * r * .88, Math.sin(a) * r * .88, .02)); }
};
SHIELDS.morannon = sh => {
  // the tall shield of the Black Gate: dark iron, a crown of points at the top and the Eye in red
  const tex = ctex('shield-morannon', 200, 320, (x, w, h) => {
    x.fillStyle = '#121112'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#3a3634'; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20);
    eyeOf(x, w / 2, h * .42, w * .36, h * .1); grime(x, w, h, 60, .18);
  });
  const k = new THREE.Shape(), w = .36, H = .6;
  k.moveTo(-w / 2, H * .38); for (let i = 0; i <= 4; i++) { const x = -w / 2 + i * w / 4; k.lineTo(x, H * .38 + (i % 2 ? .06 : .1)); } k.lineTo(w / 2, H * .38);
  k.lineTo(w / 2 * .9, -H * .42); k.lineTo(0, -H / 2 - .03); k.lineTo(-w / 2 * .9, -H * .42); k.closePath();
  const back = part(slab(k, .02, .004), BLACKIRON(), 0, 0, -.004); back.scale.set(1.06, 1.04, 1); sh.add(back);
  sh.add(part(slab(k, .026, .002), TEXM(tex, { roughness: .7, metalness: .2 }), 0, 0, .006));
  for (const y of [.2, -.22]) sh.add(part(G3.box(.37, .024, .03), BLACKIRON(), 0, y, .022));
  sh.add(part(G3.box(.022, .5, .03), BLACKIRON(), 0, -.02, .024));
};

/* ===================== helms ===================== */
HELMS.mordor = HELMS.mordorCrest = (head, st) => {
  // a crude, rusted iron cap with a nasal bar, cheek plates and two hooked spikes
  const r = RUST();
  head.add(part(G3.lathe([[.132, -.02], [.134, .05], [.118, .12], [.085, .18], [.045, .215], [0, .225]], 9), r, 0, .04, 0));
  head.add(part(G3.box(.022, .1, .022), r, 0, .055, .128));
  for (const s of [-1, 1]) { head.add(part(G3.box(.014, .12, .08), r, s * .12, .0, .05, 0, -s * .3, s * .1)); head.add(part(G3.cone(.016, .1, 4), BLACKIRON(), s * .08, .23, -.03, -.3, 0, -s * .7)); }
  head.add(part(G3.tor(.13, .014), C(0x5a1a10), 0, .06, 0, Math.PI / 2));
  for (let i = 0; i < 5; i++) head.add(part(G3.sph(.009, 5, 4), BLACKIRON(), Math.sin(i - 2) * .125, .07, Math.cos(i - 2) * .125));
  if (st.helm === 'mordorCrest') { // a captain: a tall black spike and a mane of red horsehair
    head.add(part(G3.cone(.03, .24, 5), BLACKIRON(), 0, .36, -.02));
    head.add(part(G3.box(.03, .1, .3), C(0x6a1610), 0, .25, -.1, -.35));
  }
};
HELMS.morannon = HELMS.morannonCrest = (head, st) => {
  // the full-face helm of the Black Gate: a tall iron mask with narrow eye slits and a row of spikes over the crown
  const ir = BLACKIRON(), big = st.helm === 'morannonCrest';
  const hl = part(G3.lathe([[.135, -.09], [.138, -.02], [.136, .06], [.124, .13], [.098, .19], [.06, .23], [0, .245]], 12), ir, 0, .04, 0); hl.scale.z = 1.08; head.add(hl);
  // the mask: a flat face plate from brow to chin, ridged down the middle
  head.add(part(G3.box(.17, .2, .03), ir, 0, .0, .13, -.06));
  head.add(part(G3.box(.02, .22, .02), IRON(), 0, .0, .148, -.06));
  for (const s of [-1, 1]) {
    head.add(part(G3.box(.055, .012, .02), VOID(), s * .04, .06, .147, -.06));
    head.add(part(G3.box(.012, .09, .02), IRON(), s * .072, -.05, .146, -.06));
    head.add(part(G3.box(.02, .17, .11), ir, s * .125, -.02, .06, 0, -s * .2, 0));
  }
  for (let i = -2; i <= 2; i++) head.add(part(G3.cone(.018 + (i ? 0 : .006), (big ? .2 : .12) - Math.abs(i) * .025, 4), ir, 0, .29 - Math.abs(i) * .02 + (big ? .04 : 0), i * .05, i * .3 - .1, 0, 0));
  if (big) for (const s of [-1, 1]) head.add(limb([s * .12, .16, 0], [s * .26, .3, -.06], .022, M(0x2a221c, { roughness: .6 }), .004));
};
HELMS.mouth = head => {
  // the Mouth of Sauron: a towering helm that hides all but the mouth, written over with red runes
  const ir = M(0x24201f, { map: steelTex(), metalness: .78, roughness: .34 });
  const hl = part(G3.lathe([[.128, -.03], [.132, .04], [.127, .11], [.113, .17], [.09, .23], [.062, .28], [.032, .32], [0, .34]], 8), ir, 0, .03, -.03); hl.scale.set(1, 1, 1.25); hl.rotation.x = -.42; head.add(hl);
  head.add(part(G3.box(.018, .2, .26), ir, 0, .2, -.07, -.5));
  head.add(part(G3.box(.2, .03, .04), ir, 0, .0, .115));
  for (const s of [-1, 1]) head.add(part(G3.box(.02, .14, .12), ir, s * .12, -.03, .03, 0, -s * .15, 0));
  const rune = GLOW(0xa3200f, .8);
  // a band of runes across the brow and one line of them up the front
  for (let i = -3; i <= 3; i++) { const a = i * .22; head.add(part(G3.box(.014, .022 + (i % 2 ? .008 : 0), .006), rune, Math.sin(a) * .135, .07, Math.cos(a) * .158, 0, a, 0)); }
  for (let i = 0; i < 4; i++) head.add(part(G3.box(.012, .02, .006), rune, 0, .12 + i * .045, .15 - i * .022, -.45 - i * .1));
  // the mouth: wide, grinning and raw, with too many teeth
  head.add(part(G3.box(.11, .04, .03), M(0x3a0c0c, { roughness: .6 }), 0, -.035, .088));
  for (let i = 0; i < 9; i++) head.add(part(G3.box(.009, .014, .01), M(0xd8cdb4, { roughness: .4 }), -.044 + i * .011, -.026 + (i % 2) * .002, .102));
  for (let i = 0; i < 8; i++) head.add(part(G3.box(.009, .012, .01), M(0xc9bc9e, { roughness: .4 }), -.038 + i * .011, -.046, .1));
  head.add(part(G3.box(.13, .016, .03), M(0x7a4a44, { roughness: .5 }), 0, -.012, .095));
  head.add(part(G3.box(.12, .016, .03), M(0x7a4a44, { roughness: .5 }), 0, -.058, .092));
};
HELMS.hood = (head, st) => {
  // a ragged hood pulled low (Orc trackers)
  const cl = C(st.hoodCol || 0x2a241c, { side: THREE.DoubleSide });
  const h = part(G3.sph(.14, 14, 10, Math.PI / 2 + .7, Math.PI * 2 - 1.4, 0, Math.PI * .62), cl, 0, .04, -.01); h.scale.set(1, 1.08, 1.12); head.add(h);
  head.add(part(G3.cone(.06, .14, 6), cl, 0, .12, -.12, -1.1));
  tatters(head, .14, -.05, 9, cl, .1, 3, Math.PI * 1.3, Math.PI * .35);
};

/* ===================== orcs ===================== */
Object.assign(STYLES, {
  mordorOrc:       { skin: 0x6c6553, body: 'dark', tabard: 0x3b1c15, legs: 0x2a241e, boots: 0x161311, helm: 'mordor', hair: 0x111111, hunch: .36, orc: 1, rags: 0x2e1a14, bareArms: 1, straps: 1, spad: 1 },
  mordorCaptain:   { skin: 0x6c6553, body: 'dark', tabard: 0x4a1610, legs: 0x2a241e, boots: 0x161311, helm: 'mordorCrest', hair: 0x111111, hunch: .28, orc: 1, pauldron: 1, plates: 1, rags: 0x4a1610, cape: 0x2a100c, lining: 0x4a1610, ironArms: 1 },
  morannon:        { skin: 0x544e44, body: 'dark', tabard: 0x151314, legs: 0x1b1919, boots: 0x0e0d0c, helm: 'morannon', hair: 0x0c0c0c, hunch: .2, orc: 1, plates: 1, pauldron: 1, ironArms: 1, mail: 1, strips: 1 },
  morannonCaptain: { skin: 0x544e44, body: 'dark', tabard: 0x151314, legs: 0x1b1919, boots: 0x0e0d0c, helm: 'morannonCrest', hair: 0x0c0c0c, hunch: .16, orc: 1, plates: 1, pauldron: 1, ironArms: 1, mail: 1, strips: 1, cape: 0x120e0e, lining: 0x5a120c },
  taskmaster:      { skin: 0x6a6150, body: 'skin', tabard: 0x2e2219, legs: 0x2a221b, boots: 0x161311, helm: 'none', hair: 0x0e0e0e, hunch: .3, orc: 1, bareArms: 1, straps: 1, ironArms: 1, fur: 0x2a2018, furCollar: 1, plates: 1, longHair: 1, wild: 1 },
  mordorShaman:    { skin: 0x6c6553, body: 'dark', tabard: 0x2a2018, legs: 0x251f19, boots: 0x161311, helm: 'none', hair: 0x0e0e0e, hunch: .42, orc: 1, rags: 0x3a2a1c, bones: 1, fur: 0x1f1a15, furCollar: 1, longHair: 1, cape: 0x1a1410 },
  kardush:         { skin: 0x726652, body: 'dark', tabard: 0x3a1a10, legs: 0x251f19, boots: 0x161311, helm: 'none', hair: 0x0e0e0e, hunch: .46, orc: 1, rags: 0x5a2410, bones: 1, fur: 0x3a2a1a, furCollar: 1, longHair: 1, cape: 0x2a120a, lining: 0x7a2a10 },
  mordorDrummer:   { skin: 0x6c6553, body: 0x3a2a20, tabard: 0x2a1c14, legs: 0x2a241e, boots: 0x161311, helm: 'mordor', hair: 0x111111, hunch: .3, orc: 1, bareArms: 1, straps: 1, rags: 0x3a1c14 },
  tracker:         { skin: 0x6c6553, body: 0x3a3226, tabard: 0x2e2a20, legs: 0x2a241e, boots: 0x161311, helm: 'hood', hoodCol: 0x302a20, hair: 0x111111, hunch: .4, orc: 1, rags: 0x302a20, bareArms: 1, straps: 1 },
  stalker:         { skin: 0x58584c, body: 'skin', tabard: 0x161412, legs: 0x1a1816, boots: 0x111010, helm: 'hood', hoodCol: 0x141313, hair: 0x0c0c0c, hunch: .55, orc: 1, rags: 0x161412, bareArms: 1, straps: 1, cape: 0x121110 },
  mouth:           { skin: 0xb09a8c, body: 'dark', tabard: 0x1a1214, legs: 0x16121a, boots: 0x100d0c, helm: 'mouth', hair: 0x0a0a0a, cape: 0x0e0c0e, lining: 0x4a0c0c, pauldron: 1, plates: 1, gilt: 1 }
});
/* weapons and gear drawn by look.gear */
ARMS.lash = (hand, off, up) => {
  // the Taskmaster's whip: a short iron-bound handle and a long lash curling out across the ground
  const lea = M(0x2a1c12, { roughness: .85 });
  hand.add(part(G3.cyl(.022, .02, .2, 6), lea, 0, .03, 0, .35)); hand.add(part(G3.cyl(.026, .026, .03, 6), BLACKIRON(), 0, .13, .04, .35));
  hand.add(tube([[0, .14, .05], [.05, .3, .25], [.22, .2, .5], [.35, -.15, .55], [.3, -.35, .3], [.42, -.45, .1]], .011, .003, lea, 20));
};
/* the shaman's spear: a horned skull and red rags bound under its head (the spear itself is drawn by arm()) */
ARMS.skullStaff = hand => {
  const t = new THREE.Group(); t.rotation.x = .12; hand.add(t);
  const bone = M(0xd9ceb3, { roughness: .6 });
  const sk = part(G3.sph(.065, 10, 8), bone, 0, 1.42, .035); sk.scale.set(.9, 1, 1.1); t.add(sk);
  t.add(part(G3.box(.06, .03, .06), bone, 0, 1.37, .06));
  for (const s of [-1, 1]) { t.add(part(G3.sph(.014, 6, 5), VOID(), s * .024, 1.43, .09)); t.add(limb([s * .05, 1.46, .03], [s * .13, 1.55, -.02], .014, bone, .004)); }
  for (let i = 0; i < 4; i++) t.add(part(G3.box(.022, .16, .006), C(0x6a1a10), Math.sin(i * 1.6) * .03, 1.28, Math.cos(i * 1.6) * .03, 0, i * 1.6, .25));
};
/* Kardûsh the Firecaller: a spear wreathed in living flame */
ARMS.fireStaff = hand => {
  const t = new THREE.Group(); t.rotation.x = .12; hand.add(t);
  for (let i = 0; i < 5; i++) t.add(part(G3.cone(.045 - i * .004, .2, 6), GLOW(i % 2 ? 0xffb347 : 0xff6a14, 1.3), Math.sin(i * 1.3) * .035, 1.5 + i * .06, Math.cos(i * 1.3) * .035, Math.sin(i) * .3, 0, Math.cos(i) * .3));
  t.add(part(G3.sph(.05, 8, 6), GLOW(0xffe08a, 1.6), 0, 1.62, 0));
  for (let i = 0; i < 3; i++) t.add(part(G3.tor(.03, .007), BLACKIRON(), 0, 1.28 + i * .05, 0, Math.PI / 2));
};
ARMS.chestDrum = (hand, off, up) => {
  // a Mordor war drum of black hide on a frame of bone, slung across the chest, and a knotted beater
  const hide = M(0x2e2420, { map: leatherTex(), roughness: .85 }), bone = M(0xcfc2a2, { roughness: .6 });
  const d = new THREE.Group(); d.position.set(0, .2, .3); d.rotation.x = .1; up.add(d);
  d.add(part(G3.cyl(.2, .2, .26, 14), HIDE(0x4a3426), 0, 0, 0, Math.PI / 2));
  d.add(part(G3.cyl(.205, .205, .02, 14), hide, 0, 0, .135, Math.PI / 2));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; d.add(part(G3.box(.012, .012, .26), bone, Math.cos(a) * .2, Math.sin(a) * .2, 0)); }
  const eye = new THREE.Group(); eye.position.set(0, 0, .147); d.add(eye);
  put(eye, part(G3.sph(.07, 10, 8), GLOW(0xb5321a, .7), 0, 0, 0)).scale.set(1, .45, .1);
  eye.add(part(G3.box(.01, .055, .01), VOID(), 0, 0, .006));
  hand.add(part(G3.cyl(.016, .02, .42, 6), bone, 0, .15, 0, .9)); hand.add(part(G3.sph(.04, 8, 6), hide, 0, .33, .17));
};
ARMS.ghostBlade = hand => {
  const sw = new THREE.Group(); sw.rotation.x = .5; hand.add(sw);
  const L = .55, bl = new THREE.Shape(); bl.moveTo(-.02, 0); bl.lineTo(-.016, L * .85); bl.lineTo(0, L); bl.lineTo(.02, L * .8); bl.lineTo(.022, 0); bl.closePath();
  sw.add(part(slab(bl, .008, .002), GHOST(.62), 0, .07, 0)); sw.add(part(G3.box(.12, .02, .03), GHOST(.62), 0, .06, 0));
};
ARMS.morgulKnife = (hand, off, up) => {
  // the Morgul blade, sheathed at the belt: a pale, faintly glowing hilt
  up.add(part(G3.box(.03, .2, .02), M(0x1a1616), -.17, -.08, .1, 0, 0, .5));
  up.add(part(G3.cyl(.012, .012, .08, 6), GLOW(0x9fd8b8, .5), -.12, .03, .1, 0, 0, .5));
};

/* ===================== the Ringwraiths ===================== */
function ringwraith(m, look, gear, seated) {
  const wk = look.style === 'witchking', g = new THREE.Group(); g.scale.setScalar(wk ? 1.08 : 1.03);
  const robe = C(0x0d0d11), robeD = C(0x08080a), dbl = C(0x0c0c0f, { side: THREE.DoubleSide }), steel = M(0x4c4946, { map: steelTex(), metalness: .78, roughness: .4 });
  const to = new THREE.Group(); g.add(to);
  if (!seated) {
    // a long robe falling to the ground, ragged at the hem
    to.add(part(G3.lathe([[0, .1], [.27, .1], [.255, .2], [.22, .4], [.19, .58], [.175, .72], [.19, .84], [.13, .92], [0, .94]], 18), robe, 0, 0, 0));
    for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + .2; to.add(limb([Math.sin(a) * .17, .74, Math.cos(a) * .17], [Math.sin(a) * .27, .16, Math.cos(a) * .27], .018, robeD)); }
    tatters(to, .27, .14, 18, dbl, .16, 1);
    // armoured boots just showing under the robe
    for (const s of [-1, 1]) { const b = part(G3.sph(.07, 10, 8), steel, s * .09, .05, .14); b.scale.set(1, .6, 1.5); to.add(b); }
  } else {
    for (const s of [-1, 1]) {
      to.add(limb([s * .1, .46, 0], [s * .21, .32, .2], .075, robe));
      to.add(limb([s * .21, .32, .2], [s * .23, .08, .17], .062, steel, .058));
      put(to, part(G3.sph(.07, 10, 8), steel, s * .23, .05, .23)).scale.set(1, .6, 1.4);
      to.add(part(G3.sph(.055, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), steel, s * .21, .33, .23, -.9));
      // the skirts of the robe hang down either side of the saddle
      const sk = part(G3.box(.05, .42, .32), dbl, s * .25, .26, -.02, 0, 0, s * .25); to.add(sk);
      tatters(to, .02, .06, 5, dbl, .14, 2 + s, .6, s > 0 ? Math.PI / 2 - .3 : -Math.PI / 2 - .3);
    }
    to.add(part(G3.cyl(.17, .2, .14, 14), robe, 0, .46, 0));
  }
  const up = new THREE.Group(); up.position.y = seated ? .5 : .42; to.add(up);
  // chest and shoulders under a heavy mantle
  const chest = part(G3.lathe([[0, -.02], [.15, -.02], [.17, .12], [.19, .25], [.18, .32], [.12, .38], [0, .4]], 16), robe, 0, 0, 0); chest.scale.set(1.1, 1, .82); up.add(chest);
  up.add(part(G3.tor(.16, .02), M(0x1a1410, { map: leatherTex() }), 0, .02, 0, Math.PI / 2));
  const mantle = part(G3.lathe([[.06, .47], [.16, .43], [.24, .35], [.27, .24], [.28, .16]], 16), dbl, 0, 0, 0); mantle.scale.set(1.08, 1, .92); up.add(mantle);
  tatters(up, .275, .17, 14, dbl, .11, 4);
  if (wk) for (const s of [-1, 1]) pauldron(up, s, BLACKIRON(), true, true);
  // a long cloak from the shoulders, torn at the bottom
  const cpts = seated ? [[.17, .42], [.22, .36], [.27, .15], [.31, -.06], [.34, -.2]] : [[.17, .42], [.22, .36], [.27, .1], [.3, -.15], [.33, -.3]];
  const tl = Math.PI * 1.2, ts = Math.PI - tl / 2;
  up.add(part(G3.lathe(cpts, 18, ts, tl), dbl, 0, 0, -.02));
  tatters(up, cpts[cpts.length - 1][0], cpts[cpts.length - 1][1] + .01, 12, dbl, .16, 5, tl * .95, ts + .05);
  // arms: wide sleeves and armoured gauntlets
  const arms = [[[.18, .34, 0], [.26, .17, .09], [.27, .06, .23], [.27, .04, .27]], [[-.18, .34, 0], [-.25, .19, .08], [-.2, .11, .21], [-.19, .09, .25]]];
  for (const [sh, el, wr, hd] of arms) {
    up.add(limb(sh, el, .065, robe));
    up.add(limb(el, lerp3(el, wr, .82), .06, robe, .095));
    up.add(limb(lerp3(el, wr, .5), wr, .048, steel, .052));
    const fist = part(G3.sph(.05, 10, 8), steel, ...hd); fist.scale.set(.95, 1.05, 1.15); up.add(fist);
    for (let k = 0; k < 3; k++) up.add(part(G3.box(.06, .012, .02), steel, hd[0], hd[1] + .02 - k * .02, hd[2] + .035));
    if (wk) up.add(part(G3.cone(.014, .06, 4), BLACKIRON(), hd[0] + (hd[0] > 0 ? .05 : -.05), hd[1] + .05, hd[2] - .06, 0, 0, hd[0] > 0 ? -1.2 : 1.2));
  }
  // the hood: a deep cowl with only darkness inside
  const head = new THREE.Group(); head.position.set(0, .62, .02); up.add(head);
  // a deep cowl drawn forward: its opening shows nothing but darkness
  const hood = part(G3.sph(.15, 16, 12, Math.PI / 2 + .36, Math.PI * 2 - .72, 0, Math.PI * .8), dbl, 0, 0, .0); hood.scale.set(1, 1.2, 1.3); hood.rotation.x = .2; head.add(hood);
  head.add(part(G3.sph(.135, 12, 10), VOID(), 0, -.02, -.0));
  head.add(part(G3.cone(.08, .2, 7), dbl, 0, .16, -.08, -.55));
  head.add(part(G3.cyl(.11, .17, .12, 12), dbl, 0, -.15, -.02));
  if (wk) {
    // the crown-helm of the Witch-king: an iron band of long, cruel spikes over the cowl
    const ir = M(0x34302d, { map: steelTex(), metalness: .8, roughness: .36 });
    put(head, part(G3.sph(.15, 14, 8, 0, Math.PI * 2, 0, Math.PI * .42), ir, 0, .02, -.01)).scale.set(1.02, 1.2, 1.14);
    head.add(part(G3.tor(.148, .016), ir, 0, .07, 0, Math.PI / 2 - .08));
    const lit = (m.ux || []).includes('crown');
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2, front = Math.cos(a), L = .2 + (front + 1) * .06;
      head.add(part(G3.cone(.018, L, 4), ir, Math.sin(a) * .15, .1 + L / 2, Math.cos(a) * .16, -front * .25, 0, Math.sin(a) * .25));
      if (lit && front > .3) head.add(part(G3.sph(.012, 6, 5), GLOW(0xb8f0c8, 1.2), Math.sin(a) * .175, .1 + L * .98, Math.cos(a) * .19));
    }
    // a face-guard of iron plates drawn down over the void
    for (const s of [-1, 1]) head.add(part(G3.box(.05, .14, .015), ir, s * .06, -.02, .135, -.1, s * .35, 0));
  }
  if (gear.morgulBlade) gear.morgulKnife = 1;
  g.userData.to = up; g.userData.head = head;
  return g;
}
RIDERS.wraith = (m, look, gear, seated) => ringwraith(m, look, gear, seated);

/* ===================== Fell Beasts ===================== */
BEASTS.fellbeast = (mk, m) => {
  const g = new THREE.Group(), armoured = !!mk.barded;
  const hide = HIDE(0x2f3036, { roughness: .6 }), belly = HIDE(0x4a4848, { roughness: .7 }), horn = M(0x24201e, { roughness: .45 });
  const membrane = M(0x1f2026, { roughness: .82, side: THREE.DoubleSide });
  const membraneIn = M(0x2e2a2e, { roughness: .9, side: THREE.DoubleSide });
  // body: lean, long and ridged
  const torso = part(G3.sph(.42, 16, 12), hide, 0, 1.12, -.05); torso.scale.set(.82, .78, 1.55); g.add(torso);
  const und = part(G3.sph(.38, 14, 10), belly, 0, 1.0, .0); und.scale.set(.72, .6, 1.4); g.add(und);
  for (let i = 0; i < 6; i++) put(g, part(G3.tor(.3 - Math.abs(i - 2.5) * .035, .02), belly, 0, 1.03, -.45 + i * .18, 0, 0, 0)).scale.set(1, .5, 1);
  // a long serpent neck rearing up, and the narrow, toothed head
  const neck = [[0, 1.3, .5], [0, 1.65, .82], [0, 2.1, .9], [0, 2.42, 1.18], [0, 2.5, 1.38]];
  g.add(tube(neck, .19, .085, hide));
  for (let i = 0; i < 9; i++) { const t = i / 8, p = new THREE.CatmullRomCurve3(neck.map(v => new THREE.Vector3(...v))).getPointAt(t); g.add(part(G3.cone(.03, .1, 4), horn, p.x, p.y + .12 - t * .05, p.z - .08 + t * .04, -.6)); }
  const head = new THREE.Group(); head.position.set(0, 2.52, 1.42); head.rotation.x = .35; g.add(head);
  const skull = part(G3.sph(.13, 12, 10), hide, 0, .02, 0); skull.scale.set(.9, .8, 1.3); head.add(skull);
  const snout = part(G3.cone(.085, .42, 8), hide, 0, .0, .3, Math.PI / 2); snout.scale.set(1, .7, 1); head.add(snout);
  const jaw = part(G3.cone(.065, .36, 8), belly, 0, -.08, .26, Math.PI / 2 + .45); jaw.scale.set(1, .6, 1); head.add(jaw);
  head.add(part(G3.box(.06, .05, .2), M(0x4a0e0c, { roughness: .6 }), 0, -.06, .2, .2));
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) head.add(part(G3.cone(.008, .04, 4), M(0xd8cfb8), s * (.04 - i * .005), -.05, .1 + i * .045, Math.PI));
  for (const s of [-1, 1]) {
    head.add(part(G3.sph(.02, 8, 6), GLOW(0xc9a83a, .6), s * .08, .06, .1));
    head.add(limb([s * .06, .08, -.06], [s * .14, .18, -.34], .03, horn, .006));
    head.add(limb([s * .09, .0, -.08], [s * .18, .02, -.26], .02, horn, .004));
  }
  // hind legs gripping the ground with hooked talons
  for (const s of [-1, 1]) {
    const hip = [s * .28, 1.0, -.45], knee = [s * .46, .62, -.12], ank = [s * .4, .24, -.38], ft = [s * .42, .05, -.12];
    g.add(limb(hip, knee, .19, hide, .13)); g.add(limb(knee, ank, .11, hide, .08)); g.add(limb(ank, ft, .06, belly, .05));
    for (let i = -1; i <= 1; i++) { g.add(limb(ft, [s * .42 + i * .1, .03, .06], .03, belly, .02)); g.add(part(G3.cone(.022, .1, 4), horn, s * .42 + i * .1, .03, .1, Math.PI / 2 + .3)); }
    g.add(part(G3.cone(.02, .09, 4), horn, s * .42, .04, -.24, -Math.PI / 2 - .3));
  }
  // a long whip of a tail
  g.add(tube([[0, 1.08, -.7], [0, .95, -1.2], [.15, .6, -1.6], [.45, .3, -1.85], [.75, .15, -1.75], [.9, .12, -1.5]], .14, .02, hide));
  put(g, part(G3.cone(.06, .18, 4), horn, .95, .12, -1.42, Math.PI / 2, 0, 0)).scale.set(1, 1, .3);
  // wings: great bony arms raised high, the skin torn and ragged between the fingers
  for (const s of [-1, 1]) {
    const root = [s * .3, 1.45, .3], elbow = [s * 1.05, 2.35, .05], wrist = [s * 1.7, 2.75, -.3];
    g.add(limb(root, elbow, .085, hide, .06)); g.add(limb(elbow, wrist, .06, hide, .035));
    g.add(part(G3.cone(.035, .16, 4), horn, wrist[0] + s * .05, wrist[1] + .1, wrist[2], 0, 0, -s * .5));
    const fingers = [[s * 2.25, 1.85, -.75], [s * 1.95, 1.35, -.95], [s * 1.45, 1.1, -1.0], [s * .95, 1.05, -.9]];
    for (const f of fingers) g.add(limb(wrist, f, .03, hide, .01));
    const chain = [elbow, wrist, ...fingers, [s * .35, 1.12, -.6], root];
    // the membrane, between each finger and the next, with a scalloped trailing edge
    const span = [wrist, ...fingers, [s * .35, 1.12, -.6]];
    for (let i = 0; i < span.length - 1; i++) {
      const a = span[i], b = span[i + 1], mid = lerp3(lerp3(a, b, .5), wrist, .22);
      g.add(tri(wrist, a, mid, i % 2 ? membrane : membraneIn)); g.add(tri(wrist, mid, b, i % 2 ? membrane : membraneIn));
    }
    g.add(tri(root, elbow, wrist, membrane)); g.add(tri(root, wrist, [s * .35, 1.12, -.6], membraneIn));
    void chain;
  }
  // harness, saddle and reins
  const lea = M(0x241a14, { map: leatherTex(), roughness: .8 }), iron = BLACKIRON();
  g.add(part(G3.box(.5, .1, .62), lea, 0, 1.45, .32)); g.add(part(G3.box(.48, .22, .06), lea, 0, 1.55, .02, -.2));
  for (const s of [-1, 1]) { g.add(limb([s * .22, 1.42, .32], [s * .3, 1.05, .35], .018, lea)); g.add(part(G3.tor(.05, .012), iron, s * .3, 1.02, .35, 0, Math.PI / 2, 0)); }
  put(g, part(G3.tor(.2, .02), lea, 0, 1.38, .62, Math.PI / 2 - .4)).scale.set(1, 1.25, 1);
  for (const s of [-1, 1]) g.add(tube([[s * .07, 2.48, 1.55], [s * .12, 2.0, 1.05], [s * .16, 1.62, .7]], .008, .008, lea, 10));
  if (armoured) {
    // armour: an iron mask, plates down the neck and a spiked breastplate
    const ap = M(0x2e2b29, { map: steelTex(), metalness: .78, roughness: .4 });
    head.add(part(G3.box(.16, .07, .4), ap, 0, .08, .18, .1)); for (let i = 0; i < 4; i++) head.add(part(G3.cone(.02, .1, 4), ap, 0, .12, -.02 + i * .1, -.4));
    for (let i = 1; i < 8; i++) { const t = i / 9, p = new THREE.CatmullRomCurve3(neck.map(v => new THREE.Vector3(...v))).getPointAt(t), r = .19 - t * .1; const pl = part(G3.cyl(r + .025, r + .03, .09, 10, true, -Math.PI * .55, Math.PI * 1.1), ap, p.x, p.y, p.z); pl.rotation.x = -.6 + t * .3; pl.rotation.y = Math.PI; g.add(pl); }
    const bp = part(G3.sph(.34, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), ap, 0, 1.15, .45, Math.PI / 2 - .3); bp.scale.set(.85, .7, .5); g.add(bp);
    for (let i = -2; i <= 2; i++) g.add(part(G3.cone(.025, .12, 4), ap, i * .1, 1.1 - Math.abs(i) * .04, .68, Math.PI / 2));
    for (const s of [-1, 1]) g.add(part(G3.box(.06, .3, .5), ap, s * .3, 1.18, -.15, 0, 0, s * .3));
  }
  g.scale.setScalar(.92);
  g.userData.seat = [1.38 * .92 - .46, .3 * .92];
  return g;
};

/* ===================== Mordor Trolls ===================== */
FIGS.mordorTroll = (m, look, og) => {
  const chief = look.style === 'chief', g = new THREE.Group(); g.scale.setScalar(chief ? 1.24 : 1.14);
  const skin = HIDE(0x4b4a3f, { roughness: .82 }), ap = M(0x2a2725, { map: steelTex(), metalness: .7, roughness: .48 }), lea = M(0x2e221a, { map: leatherTex(), roughness: .9 });
  const red = C(chief ? 0x6a1410 : 0x4a1a12), bone = M(0xd5c9ab, { roughness: .6 });
  // legs: thick, armoured at the shin, bare taloned feet
  for (const s of [-1, 1]) {
    g.add(limb([s * .22, .95, -.05], [s * .28, .52, .08], .17, skin));
    g.add(limb([s * .28, .52, .08], [s * .27, .14, 0], .14, skin));
    g.add(part(G3.cyl(.17, .15, .3, 9), ap, s * .27, .3, .02));
    const foot = part(G3.sph(.16, 10, 8), skin, s * .27, .07, .1); foot.scale.set(1, .45, 1.5); g.add(foot);
    for (let i = -1; i <= 1; i++) g.add(part(G3.cone(.03, .09, 4), bone, s * .27 + i * .08, .05, .32, Math.PI / 2));
    g.add(part(G3.sph(.11, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), ap, s * .28, .55, .17, Math.PI / 2 - .2));
  }
  // a hanging loincloth with the Eye, and iron-studded belt
  g.add(part(G3.cyl(.4, .34, .42, 12), lea, 0, 1.0, -.02));
  const lc = part(G3.box(.34, .55, .03), red, 0, .66, .34, -.12); g.add(lc);
  const eyeTex = ctex('troll-eye', 64, 96, (x, w, h) => { x.fillStyle = chief ? '#6a1410' : '#4a1a12'; x.fillRect(0, 0, w, h); eyeOf(x, w / 2, h * .4, w * .38, h * .12); grime(x, w, h, 20, .2); });
  g.add(part(new THREE.PlaneGeometry(.34, .55), TEXM(eyeTex), 0, .66, .356, -.12));
  g.add(part(G3.tor(.4, .04), lea, 0, 1.18, 0, Math.PI / 2));
  for (let i = 0; i < 8; i++) { const a = (i / 7 - .5) * 2.4; g.add(part(G3.sph(.025, 6, 5), ap, Math.sin(a) * .41, 1.18, Math.cos(a) * .41)); }
  // a hunched, massive chest under plates of black iron
  const chest = part(G3.cap(.44, .38, 10), skin, 0, 1.58, .06); chest.scale.set(1.2, 1, .88); chest.rotation.x = .32; g.add(chest);
  const plate = part(G3.cap(.42, .28, 10), ap, 0, 1.62, .16); plate.scale.set(1.16, 1, .6); plate.rotation.x = .32; g.add(plate);
  for (let r = 0; r < 3; r++) g.add(part(G3.box(.7 - r * .06, .05, .06), ap, 0, 1.42 + r * .14, .43 - r * .05, .3));
  for (let i = 0; i < 7; i++) g.add(part(G3.sph(.02, 6, 5), M(0x8a7a5a, { metalness: .8, roughness: .3 }), -.3 + i * .1, 1.88, .3));
  // shoulders: great spiked plates; the Chieftain's carry a trophy rack of skulls and a mantle
  for (const s of [-1, 1]) {
    const pa = part(G3.sph(.25, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), ap, s * .52, 1.95, .02); pa.scale.set(1, .7, 1.1); g.add(pa);
    for (let i = 0; i < (chief ? 4 : 3); i++) g.add(part(G3.cone(.04, chief ? .26 : .18, 5), ap, s * (.46 + i * .06), 2.1 - i * .03, -.08 + i * .07, 0, 0, -s * .45));
  }
  if (chief) {
    const mantle = part(G3.lathe([[.2, .38], [.44, .25], [.55, 0], [.6, -.5], [.64, -.9]], 16, Math.PI * .45, Math.PI * 1.1), C(0x5a120e, { side: THREE.DoubleSide }), 0, 1.75, -.05); g.add(mantle);
    tatters(g, .63, .86, 14, C(0x5a120e, { side: THREE.DoubleSide }), .18, 7, Math.PI * 1.05, Math.PI * .47);
    for (let i = 0; i < 3; i++) { const sk = part(G3.sph(.07, 8, 6), bone, -.2 + i * .2, 2.38, -.3); sk.scale.set(.9, 1, 1.1); g.add(sk); g.add(part(G3.cyl(.015, .015, .5, 4), M(0x3a2a1c), -.2 + i * .2, 2.15, -.32)); }
  }
  // head: thrust forward, under a heavy iron helm with a face guard
  const head = new THREE.Group(); head.position.set(0, 2.08, .42); g.add(head);
  head.add(part(G3.sph(.18, 12, 10), skin, 0, 0, 0)); head.add(part(G3.box(.26, .13, .2), skin, 0, -.1, .1));
  for (const s of [-1, 1]) { head.add(part(G3.cone(.025, .09, 4), bone, s * .08, -.12, .2, -.2)); head.add(part(G3.sph(.022, 6, 5), GLOW(0xd8a62a, .7), s * .065, .02, .16)); }
  head.add(part(G3.sph(.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.1), ap, 0, .03, -.01));
  head.add(part(G3.box(.05, .16, .05), ap, 0, .02, .19));
  head.add(part(G3.box(.3, .04, .05), ap, 0, .07, .17));
  if (chief) for (const s of [-1, 1]) head.add(limb([s * .16, .12, -.02], [s * .36, .36, -.12], .05, bone, .012));
  else head.add(part(G3.cone(.04, .2, 5), ap, 0, .28, -.04));
  // arms, with iron vambraces
  const R = [[.6, 1.92, .05], [.74, 1.38, .22], [.66, 1.0, .55]], L = [[-.6, 1.92, .05], [-.72, 1.42, .22], [-.56, 1.1, .55]];
  for (const [a, b, c] of [R, L]) { g.add(limb(a, b, .14, skin)); g.add(limb(b, c, .13, skin)); g.add(limb(lerp3(b, c, .25), c, .145, ap, .155)); g.add(part(G3.sph(.14, 10, 8), skin, ...c)); }
  // the weapon: a great cleaver for a warrior, a two-handed axe for a Chieftain
  const w = new THREE.Group(); w.position.set(.66, .95, .6); w.rotation.set(.45, 0, -.15); g.add(w);
  if (chief) {
    w.add(part(G3.cyl(.045, .05, 2.1, 6), M(0x3a2a1c, { roughness: .9 }), 0, .7, 0));
    const ax = new THREE.Shape(); ax.moveTo(0, -.18); ax.quadraticCurveTo(.4, -.36, .52, -.12); ax.quadraticCurveTo(.6, .2, .48, .42); ax.quadraticCurveTo(.3, .22, 0, .18); ax.closePath();
    for (const s of [-1, 1]) { const b = part(slab(ax, .04, .006), M(0x4a4642, { map: steelTex(), metalness: .78, roughness: .4 }), 0, 1.5, 0, 0, s > 0 ? 0 : Math.PI, 0); b.scale.set(s > 0 ? 1 : .7, s > 0 ? 1 : .7, 1); w.add(b); }
    w.add(part(G3.cone(.05, .3, 5), ap, 0, 1.86, 0));
  } else if (look.style === 'loader') {
    // the catapult's loader: a great boulder hugged in both arms, ready to drop in the bucket
    w.rotation.set(0, 0, 0); w.position.set(.05, 1.12, .78);
    const rock = part(G3.sph(.34, 12, 9), M(0x5a5650, { roughness: .95 }), 0, 0, 0); rock.scale.set(1.1, .9, 1); w.add(rock);
    for (let i = 0; i < 5; i++) w.add(part(G3.box(.12, .1, .1), M(0x4a4640, { roughness: .95 }), Math.sin(i * 1.7) * .3, Math.cos(i * 2.3) * .22, Math.cos(i * 1.7) * .3, i, i * .7, 0));
  } else if (og.drum) {
    w.add(part(G3.cyl(.04, .05, .7, 6), bone, 0, .2, 0)); w.add(part(G3.sph(.1, 8, 6), lea, 0, .55, 0));
  } else {
    w.add(part(G3.cyl(.045, .045, .4, 6), lea, 0, 0, 0));
    const cl = new THREE.Shape(); cl.moveTo(-.1, 0); cl.lineTo(-.12, 1.0); cl.lineTo(.06, 1.15); cl.lineTo(.2, .9); cl.lineTo(.16, .2); cl.lineTo(.1, 0); cl.closePath();
    w.add(part(slab(cl, .04, .006), M(0x504a44, { map: steelTex(), metalness: .75, roughness: .45 }), 0, .2, 0));
    w.add(part(G3.box(.34, .07, .1), ap, 0, .2, 0));
  }
  if (og.drum) {
    // a war drum of Mordor slung at its side: a hide drum on a frame of bone, a red Eye painted on it
    const d = new THREE.Group(); d.position.set(-.2, 1.25, .62); g.add(d);
    d.add(part(G3.cyl(.34, .34, .46, 16), HIDE(0x4a3426), 0, 0, 0, Math.PI / 2));
    const dt = ctex('troll-drum', 128, 128, (x, w2, h2) => { x.fillStyle = '#c8b48e'; x.fillRect(0, 0, w2, h2); eyeOf(x, w2 / 2, h2 / 2, w2 * .36, h2 * .14); grime(x, w2, h2, 30, .15); });
    d.add(part(G3.cyl(.345, .345, .02, 16), TEXM(dt), 0, 0, .24, Math.PI / 2));
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; d.add(part(G3.box(.02, .02, .48), bone, Math.cos(a) * .34, Math.sin(a) * .34, 0)); }
  }
  return g;
};

/* ===================== the Spectres ===================== */
function GHOST(op = .5) { return M(0xa8e0cf, { emissive: 0x2f7a66, emissiveIntensity: .7, roughness: .35, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }); }
RIDERS.spectre = (m, look, gear) => {
  // a drowned, pale ghost of the Dead Marshes: tattered and see-through, drifting above the ground
  const g = new THREE.Group(), gh = GHOST(.48), gh2 = GHOST(.3), face = M(0xd8f2e6, { emissive: 0x6ab8a0, emissiveIntensity: .8, transparent: true, opacity: .75, roughness: .3 });
  const to = new THREE.Group(); to.position.y = .1; g.add(to);
  to.add(part(G3.lathe([[0, .1], [.24, .1], [.22, .25], [.18, .5], [.16, .72], [.17, .84], [.12, .92], [0, .94]], 16), gh, 0, 0, 0));
  tatters(to, .24, .12, 14, gh2, .22, 9);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; to.add(tube([[Math.sin(a) * .2, .2, Math.cos(a) * .2], [Math.sin(a + .4) * .26, .0, Math.cos(a + .4) * .26], [Math.sin(a + .8) * .2, -.05, Math.cos(a + .8) * .2]], .025, .004, gh2, 8)); }
  const up = new THREE.Group(); up.position.y = .42; to.add(up);
  const ch = part(G3.lathe([[0, -.02], [.14, -.02], [.16, .14], [.17, .26], [.14, .34], [.08, .38], [0, .4]], 14), gh, 0, 0, 0); ch.scale.set(1.05, 1, .75); up.add(ch);
  for (let r = 0; r < 4; r++) up.add(part(G3.tor(.12 - r * .006, .008, Math.PI), face, 0, .12 + r * .055, .02, 0, Math.PI / 2, Math.PI / 2));
  const arms = [[[.17, .33, 0], [.27, .2, .12], [.27, .07, .25], [.27, .05, .28]], [[-.17, .33, 0], [-.28, .26, .14], [-.26, .22, .3], [-.26, .22, .33]]];
  for (const [sh, el, wr, hd] of arms) { up.add(limb(sh, el, .04, gh)); up.add(limb(el, wr, .034, gh, .06)); up.add(part(G3.sph(.034, 8, 6), face, ...hd)); for (let k = 0; k < 3; k++) up.add(limb(hd, [hd[0] + (k - 1) * .02, hd[1] - .02, hd[2] + .07], .007, face)); }
  tatters(up, .27, .24, 6, gh2, .14, 3, .9, Math.PI / 2 - .2);
  tatters(up, .27, .3, 6, gh2, .14, 5, .9, -Math.PI / 2 - .5);
  const head = new THREE.Group(); head.position.set(0, .56, .04); up.add(head);
  const sk = part(G3.sph(.1, 14, 10), face, 0, .02, 0); sk.scale.set(.85, 1.1, .95); head.add(sk);
  for (const s of [-1, 1]) { const e = part(G3.sph(.026, 8, 6), VOID(), s * .035, .03, .075); e.scale.set(1, 1.2, .5); head.add(e); head.add(part(G3.sph(.008, 5, 4), GLOW(0xe8fff4, 1.4), s * .035, .03, .088)); }
  head.add(part(G3.box(.05, .05, .02), VOID(), 0, -.05, .075));
  for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.8; head.add(tube([[Math.sin(a) * .09, .08, Math.cos(a) * .07 - .02], [Math.sin(a) * .13, -.1, Math.cos(a) * .08 - .06], [Math.sin(a) * .15, -.32 - (i % 3) * .05, Math.cos(a) * .06 - .1]], .012, .003, gh2, 8)); }
  if (gear.sword) { delete gear.sword; gear.ghostBlade = 1; }
  g.userData.to = up; g.userData.head = head;
  return g;
};
/* shared with models-eye.js (this file is a block, so its helpers are not globals) */
window.MORDOR3D = { lerp3, C, HIDE, IRON, BLACKIRON, RUST, GLOW, VOID, tube, tri, tatters, eyeOf, morgulMoon, ringwraith, GHOST };
}
