/* War Table – figures for Legions of Mordor: the War Mûmak of Harad and the Royal War Mûmak with their Howdahs, the Haradrim
   (red head-wraps and veils, serpent banners, curved blades), the Easterlings (gold lamellar, masked helms, halberds) and the
   Black Dragon cult (black and gold, dragon crests). Loaded after models-eye.js; uses the helpers of models.js and models-mordor.js. */
{
const { C, HIDE, BLACKIRON, RUST, GLOW, VOID, tube } = window.MORDOR3D;
const BRONZE = () => M(0xb07a34, { map: steelTex(), metalness: .85, roughness: .32 });
const BGOLD = () => M(0xd9a843, { metalness: .9, roughness: .26 });
const JET = () => M(0x141216, { map: steelTex(), metalness: .78, roughness: .3 });
const RED = 0x8a1a14, DRED = 0x4e0f0c, BLK = 0x16120f, PLUM = 0x3e1830, DPLUM = 0x26101e;

/* ===================== the War Mûmak ===================== */
/* A great grey beast with four tusks, ears like sails and a long trunk, under a red and gold harness; on its back a tall wooden
   Howdah of two decks and a look-out platform hung with banners. The crew are models of their own, set on the decks by the game. */
FIGS.mumak = m => {
  const g = new THREE.Group(), royal = !!(UNITS[m.uid].look.royal);
  const hide = HIDE(0x6d655c, { roughness: .86 }), hideD = HIDE(0x544d45, { roughness: .9 }), hideL = HIDE(0x7e776c, { roughness: .85 });
  const tusk = M(0xe2d6b8, { roughness: .4 }), toe = M(0xcfc3a6, { roughness: .5 }), cloth = C(royal ? 0x6e1410 : RED), clothD = C(DRED), gold = BGOLD(), ir = BLACKIRON(), rope = M(0x8a7550, { roughness: .95 });
  const wood = M(0x5a3c24, { map: leatherTex(), roughness: .9 }), woodD = M(0x3c281a, { map: leatherTex(), roughness: .92 }), paint = C(royal ? 0xb08a2a : 0x8a2a1a);
  // the body: a huge barrel of hide with folds, a high back and a sagging belly
  put(g, part(G3.sph(1, 20, 16), hide, 0, 3.05, -.2)).scale.set(1.55, 1.3, 2.55);
  put(g, part(G3.sph(1, 18, 14), hideL, 0, 2.45, -.1)).scale.set(1.35, .9, 2.2);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) put(g, part(G3.tor(1.0, .035, Math.PI), hideD, s * (1.18 + Math.sin(i) * .04), 2.85, -1.9 + i * .72, 0, Math.PI / 2, Math.PI / 2)).scale.set(1, 1.2, .3);
  // four pillar legs with folded knees and broad round feet with pale toenails
  for (const [x, z] of [[.95, 1.55], [-.95, 1.55], [.9, -1.75], [-.9, -1.75]]) {
    g.add(limb([x, 2.5, z], [x * 1.02, 1.1, z + .05], .58, hide, .66));
    g.add(limb([x * 1.02, 1.1, z + .05], [x * 1.02, .16, z + .02], .55, hide, .58));
    for (let k = 0; k < 2; k++) put(g, part(G3.tor(.58, .022), hideD, x * 1.02, 1.04 + k * .1, z + .05, Math.PI / 2));
    put(g, part(G3.cyl(.62, .66, .2, 18), hideD, x * 1.02, .1, z + .03));
    for (let k = -1; k <= 1; k++) put(g, part(G3.sph(.13, 8, 6), toe, x * 1.02 + k * .26, .1, z + .58)).scale.set(1, .7, .6);
    if (royal) g.add(part(G3.tor(.6, .05), gold, x * 1.02, .55, z + .03, Math.PI / 2));   // gold anklets
  }
  // the head: a high domed brow, deep-set small eyes, huge ears and the long trunk curling down
  const head = new THREE.Group(); head.position.set(0, 3.6, 2.6); head.scale.setScalar(1.15); g.add(head);
  put(head, part(G3.sph(.95, 18, 14), hide, 0, 0, 0)).scale.set(1, 1.05, .95);
  put(head, part(G3.sph(.5, 14, 10), hideL, 0, .55, .2)).scale.set(1.5, .8, 1);   // the twin domes of the brow
  for (const s of [-1, 1]) {
    head.add(part(G3.sph(.07, 8, 6), M(0x1a120c, { roughness: .3 }), s * .62, .12, .62));
    head.add(part(G3.box(.16, .03, .05), hideD, s * .62, .2, .65, 0, 0, s * .3));
    // the great ears: thin, wrinkled sheets fanned out from the sides of the head
    const ear = new THREE.Shape(); ear.moveTo(0, .5); ear.quadraticCurveTo(.9, .8, 1.15, .1); ear.quadraticCurveTo(1.1, -.8, .5, -1.1); ear.quadraticCurveTo(.15, -.7, 0, -.4); ear.closePath();
    const e = part(slab(ear, .05, .01), hideL, s * .78, -.05, -.2, 0, s > 0 ? -.35 : Math.PI + .35, 0); head.add(e);
    for (let k = 0; k < 4; k++) head.add(part(G3.box(.02, .7, .02), hideD, s * (1.1 + k * .2), -.15 - k * .05, -.32 - k * .08, 0, 0, s * .2));
    // the tusks: a great pair sweeping forward and up, banded; a smaller pair below them
    const tp = [[s * .38, -.55, .55], [s * .62, -1.1, 1.15], [s * .78, -.95, 1.95], [s * .8, -.3, 2.45]];
    head.add(tube(tp, .19, .05, tusk, 18));
    for (let k = 1; k < 3; k++) head.add(part(G3.tor(.15 - k * .03, royal ? .035 : .025, Math.PI * 2), royal ? gold : ir, ...tp[k], 0, s * .4, 0));
    if (royal) head.add(part(G3.cone(.07, .3, 6), gold, s * .8, -.15, 2.58, .2));
    head.add(tube([[s * .3, -.7, .55], [s * .45, -1.15, .9], [s * .5, -1.05, 1.3]], .1, .03, tusk, 10));
  }
  // the trunk: a thick tube that hangs down and curls forward at the tip
  const tr = [[0, -.2, .85], [0, -.9, 1.1], [0, -1.7, 1.2], [0, -2.4, 1.15], [0, -2.9, 1.35], [0, -2.95, 1.7]];
  head.add(tube(tr, .34, .1, hide, 22));
  for (let k = 1; k < 9; k++) { const p = lerp(tr, k / 9); head.add(part(G3.tor(.32 - k * .025, .015), hideD, p[0], p[1], p[2], Math.PI / 2 - .2)); }
  // the harness: a red caparison over the back with gold edging, girth chains and a war-mask on the brow
  const cap = part(G3.sph(1, 20, 10, 0, Math.PI * 2, 0, Math.PI * .32), cloth, 0, 3.08, -.25); cap.scale.set(1.62, 1.36, 2.6); g.add(cap);
  for (const s of [-1, 1]) {
    const flap = part(G3.box(.06, 1.25, 2.9), cloth, s * 1.5, 3.25, -.3, 0, 0, s * .35); g.add(flap);
    g.add(part(G3.box(.07, .1, 2.9), gold, s * 1.71, 2.68, -.3, 0, 0, s * .35));
    for (let k = 0; k < 5; k++) g.add(part(G3.cone(.06, .22, 5), gold, s * 1.74, 2.56, -1.5 + k * .6, Math.PI));   // gold tassels
    for (const z of [-.9, .6]) g.add(tube([[s * 1.0, 4.25, z], [s * 1.62, 3.0, z], [s * 1.45, 1.75, z], [0, 1.45, z]], .04, .04, ir, 14));   // girth chains
  }
  // the war-plate on the brow: a shield of painted wood (gold on the Royal War Mûmak) studded with spikes, the serpent on it
  const pl = new THREE.Shape(); pl.moveTo(-.45, .4); pl.quadraticCurveTo(0, .62, .45, .4); pl.lineTo(.3, -.45); pl.quadraticCurveTo(0, -.7, -.3, -.45); pl.closePath();
  const plTex = ctex(royal ? 'mumak-plate-r' : 'mumak-plate', 96, 96, (x, w, h) => { x.fillStyle = royal ? '#b8861e' : '#6e1a12'; x.fillRect(0, 0, w, h); x.strokeStyle = royal ? '#f0d070' : '#d9a843'; x.lineWidth = 6; x.strokeRect(4, 4, w - 8, h - 8); x.strokeStyle = royal ? '#6e1a12' : '#120c0a'; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(w * .5, h * .85); x.bezierCurveTo(w * .9, h * .6, w * .1, h * .45, w * .5, h * .18); x.stroke(); grime(x, w, h, 20, .2); });
  const plate = part(slab(pl, .06, .015), TEXM(plTex, { roughness: .6, metalness: royal ? .6 : .1 }), 0, .45, .88, -.35); head.add(plate);
  for (const [x, y] of [[-.3, .3], [.3, .3], [0, .5], [-.22, -.3], [.22, -.3]]) head.add(part(G3.cone(.045, .16, 5), royal ? gold : ir, x, .45 + y * .94, .95 + y * .33, Math.PI / 2 - .35));
  for (const s of [-1, 1]) head.add(tube([[s * .4, .7, .7], [s * .8, .5, .2], [s * .9, .1, -.2]], .03, .03, clothD, 8));
  // a short tail with a tuft
  g.add(tube([[0, 3.3, -2.75], [0, 2.7, -3.05], [.08, 2.1, -3.1]], .12, .05, hide, 10));
  g.add(part(G3.cone(.1, .3, 6), M(0x2a241e, { roughness: 1 }), .08, 1.9, -3.1, Math.PI));
  /* the Howdah: a lower deck with painted wooden walls, a central tower and an upper deck, a look-out platform at the back,
     ropes down the flanks and long banner poles. A destroyed Howdah is drawn as broken planks. */
  const how = new THREE.Group(); how.position.set(0, 4.32, 0); g.add(how);
  const hw = m.howdah ? m.howdah.w : 5, broken = hw <= 0;
  how.add(part(G3.box(2.5, .14, 3.2), wood, 0, 0, -.2));
  for (const z of [-1.5, -.5, .5, 1.3]) how.add(part(G3.box(2.8, .12, .14), woodD, 0, -.12, z));
  if (broken) {
    for (let i = 0; i < 9; i++) how.add(part(G3.box(.7 + rnd() * .6, .06, .12), woodD, -1 + rnd() * 2, .1 + rnd() * .2, -1.5 + rnd() * 2.6, rnd() * .5, rnd() * 3, rnd() * .6));
    return g;
  }
  // lower deck walls: plank panels painted red with a gold serpent band, a gap at the front
  const wallTex = ctex(royal ? 'howdah-royal' : 'howdah-harad', 256, 64, (x, w, h) => {
    x.fillStyle = royal ? '#8a6a1e' : '#6e1a12'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { x.fillStyle = `rgba(30,15,8,${.25 + rnd() * .2})`; x.fillRect(i * w / 12, 0, 2, h); }
    x.strokeStyle = royal ? '#f0d070' : '#d9a843'; x.lineWidth = 5; x.beginPath(); for (let i = 0; i <= w; i += 4) x.lineTo(i, h / 2 + Math.sin(i / 14) * h * .22); x.stroke();
    x.fillStyle = '#1a0c08'; x.fillRect(0, 0, w, 5); x.fillRect(0, h - 5, w, 5); grime(x, w, h, 30, .2);
  });
  const wm = TEXM(wallTex, { roughness: .85 });
  for (const [x, z, L, ry] of [[1.23, -.2, 3.1, Math.PI / 2], [-1.23, -.2, 3.1, Math.PI / 2], [0, -1.78, 2.5, 0], [-.75, 1.38, 1.0, 0], [.75, 1.38, 1.0, 0]]) how.add(part(G3.box(L, .42, .06), wm, x, .28, z, 0, ry, 0));
  for (const [x, z] of [[1.23, 1.38], [-1.23, 1.38], [1.23, -1.78], [-1.23, -1.78]]) { how.add(part(G3.cyl(.07, .08, 1.3, 8), woodD, x, .62, z)); how.add(part(G3.cone(.09, .3, 6), royal ? gold : BRONZE(), x, 1.42, z)); }
  // the central tower and the upper deck on it
  how.add(part(G3.box(.6, 1.0, 1.9), wm, 0, .55, -.35));
  for (const [x, z] of [[.3, .6], [-.3, .6], [.3, -1.3], [-.3, -1.3]]) how.add(part(G3.cyl(.06, .06, 1.1, 6), woodD, x, .55, z));
  how.add(part(G3.box(1.5, .12, 2.75), wood, 0, 1.05, -.55));
  for (const [x, z, L, ry] of [[.76, -.55, 2.75, Math.PI / 2], [-.76, -.55, 2.75, Math.PI / 2], [0, .82, 1.5, 0]]) how.add(part(G3.box(L, .3, .05), wm, x, 1.25, z, 0, ry, 0));
  // the look-out platform at the back, on four posts, with a small canopy
  for (const [x, z] of [[.36, -1.18], [-.36, -1.18], [.36, -1.85], [-.36, -1.85]]) how.add(part(G3.cyl(.05, .05, 1.15, 6), woodD, x, 1.65, z));
  how.add(part(G3.cyl(.5, .5, .1, 12), wood, 0, 2.13, -1.5));
  how.add(part(G3.tor(.5, .04), royal ? gold : woodD, 0, 2.35, -1.5, Math.PI / 2));
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; how.add(part(G3.cyl(.025, .025, .3, 5), woodD, Math.sin(a) * .48, 2.25, -1.5 + Math.cos(a) * .48)); }
  how.add(part(G3.cyl(.03, .03, 1.6, 6), woodD, 0, 2.95, -1.5));
  const canopy = part(G3.cone(.75, .45, 10), cloth, 0, 3.6, -1.5); how.add(canopy);
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; how.add(part(G3.cone(.04, .14, 4), gold, Math.sin(a) * .72, 3.32, -1.5 + Math.cos(a) * .72, Math.PI)); }
  // banner poles at the corners: long red banners with the black serpent of Harad (gold on the Royal War Mûmak)
  for (const [x, z] of [[1.23, -1.78], [-1.23, -1.78]]) {
    how.add(part(G3.cyl(.03, .035, 2.6, 6), woodD, x, 2.4, z));
    const fl = part(G3.box(.02, 1.25, .62), TEXM(bannerTex(royal ? 'serpent' : 'harad'), { side: THREE.DoubleSide }), x, 2.95, z - .33, 0, Math.PI / 2, 0); how.add(fl);
    how.add(part(G3.cone(.06, .22, 5), gold, x, 3.8, z));
  }
  // rope ladders and netting down the flanks, and the forked platform at the neck for a Mahud Beastmaster
  for (const s of [-1, 1]) for (const z of [-1.1, .3]) { how.add(tube([[s * 1.25, .2, z], [s * 1.7, -.8, z + .1], [s * 1.62, -1.7, z]], .025, .025, rope, 10)); how.add(tube([[s * 1.25, .2, z + .3], [s * 1.72, -.8, z + .38], [s * 1.64, -1.7, z + .3]], .025, .025, rope, 10)); for (let k = 0; k < 5; k++) how.add(part(G3.box(.025, .025, .32), rope, s * (1.4 + Math.sin(k * .6) * .25), -.2 - k * .35, z + .15)); }
  if (m.bup && m.bup.rappel) for (const s of [-1, 1]) how.add(tube([[s * 1.23, .6, .9], [s * 1.9, -1.5, 1.1], [s * 1.95, -3.9, 1.15]], .03, .03, rope, 12));
  const fork = new THREE.Group(); fork.position.set(0, 3.95, 2.2); g.add(fork);
  fork.add(part(G3.box(.9, .08, .7), wood, 0, 0, 0)); for (const s of [-1, 1]) fork.add(part(G3.cyl(.04, .04, .5, 6), woodD, s * .42, .22, .3));
  // upgrades: Sigils of Defiance painted on the hide, Tusk Weapons (blades lashed to the tusks), Gnarled Hide (thick grey scars)
  if (m.bup && m.bup.sigils || royal) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) g.add(part(G3.box(.02, .28, .28), GLOW(0xd8b040, .25), s * 1.56, 2.3, -1.4 + k * .9, 0, 0, s * .35));
  if (m.bup && m.bup.tusk) for (const s of [-1, 1]) { head.add(part(G3.box(.05, .7, .12), M(0xc4cad1, { map: steelTex(), metalness: .85, roughness: .3 }), s * .82, -.35, 2.3, .8)); head.add(part(G3.cone(.06, .5, 4), ir, s * .55, -1.1, 1.4, 1.6)); }
  if (m.bup && m.bup.gnarled) for (let k = 0; k < 10; k++) put(g, part(G3.sph(.16, 6, 5), hideD, (rnd() - .5) * 2.6, 2.2 + rnd() * 1.4, -2 + rnd() * 3.4)).scale.set(1.5, .5, .5);
  return g;
};
const lerp = (pts, t) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), u = f - i; return pts[i].map((v, k) => v + (pts[i + 1][k] - v) * u); };

/* ===================== helms of the South ===================== */
HELMS.haradWrap = HELMS.haradChief = HELMS.haradCommander = (head, st) => {
  // the Haradrim head-wrap: coils of red cloth round the head, a black veil over mouth and nose, a gold disc on the brow
  const red = C(st.wrap || RED), blk = C(st.veil || BLK), redD = C(new THREE.Color(st.wrap || RED).multiplyScalar(.7).getHex());
  // a rounded wrap over the crown, slightly peaked, with the folds of the cloth crossing it, and a tail falling at the back
  put(head, part(G3.sph(.13, 16, 12, 0, Math.PI * 2, 0, Math.PI * .56), red, 0, .045, -.012)).scale.set(1.02, .98, 1.08);
  put(head, part(G3.tor(.122, .026), red, 0, .065, -.006, Math.PI / 2 - .16)).scale.set(1.02, 1.1, 1);
  for (let i = 0; i < 3; i++) put(head, part(G3.tor(.118 - i * .018, .011, Math.PI), redD, 0, .1 + i * .03, -.01, 0, Math.PI / 2, .5 + i * .35)).scale.set(1, 1, .9);
  head.add(tube([[0, .06, -.13], [.02, -.05, -.17], [.04, -.2, -.17], [.05, -.32, -.14]], .04, .022, red, 10));
  // the black veil drawn across mouth and nose and up under the wrap at the sides
  const veil = part(G3.cyl(.104, .09, .11, 16, true, -Math.PI * .5, Math.PI), blk, 0, -.035, .0); head.add(veil);
  head.add(part(G3.box(.1, .09, .016), blk, 0, -.1, .08, .25));
  head.add(part(G3.cyl(.028, .028, .008, 10), BGOLD(), 0, .1, .115, Math.PI / 2 - .2));
  if (st.helm === 'haradChief' || st.helm === 'haradCommander') {
    // a Chieftain: a tall pointed spike from the wrap, banded in gold, with a red horsehair plume
    head.add(part(G3.cone(.05, .3, 8), BGOLD(), 0, .33, -.02));
    head.add(tube([[0, .42, -.03], [0, .5, -.12], [0, .38, -.26], [0, .18, -.3]], .03, .012, C(0x9a1a10), 10));
    if (st.helm === 'haradChief') for (const s of [-1, 1]) head.add(part(G3.cyl(.012, .012, .1, 6), BGOLD(), s * .1, -.04, .02));   // gold earrings
  }
};
HELMS.haradKing = (head, st) => {
  // a Haradrim King: a gold war-crown over the wrap, its front raised into a serpent's hood, tall black and red plumes
  HELMS.haradWrap(head, st);
  const gd = BGOLD();
  head.add(part(G3.cyl(.118, .124, .07, 16, true), gd, 0, .07, 0));
  for (let i = 0; i < 7; i++) { const a = (i / 6 - .5) * 2.4; head.add(part(G3.cone(.022, .1, 4), gd, Math.sin(a) * .12, .15, Math.cos(a) * .12)); }
  const hood = new THREE.Shape(); hood.moveTo(0, 0); hood.quadraticCurveTo(.09, .05, .06, .16); hood.quadraticCurveTo(0, .22, -.06, .16); hood.quadraticCurveTo(-.09, .05, 0, 0);
  head.add(part(slab(hood, .012, .003), gd, 0, .1, .12, -.2));
  for (const s of [-1, 1]) head.add(tube([[s * .04, .15, -.06], [s * .08, .38, -.12], [s * .1, .52, -.28]], .028, .01, C(s > 0 ? 0x9a1a10 : 0x111111), 10));
};
HELMS.serpentHood = (head, st) => {
  // Suladân: a high gold helm drawn up into the open hood of a cobra, its head rearing over his brow
  const gd = BGOLD(), blk = C(BLK);
  put(head, part(G3.sph(.13, 14, 10, 0, Math.PI * 2, 0, Math.PI * .55), gd, 0, .03, 0)).scale.set(1, 1.15, 1.08);
  head.add(part(G3.box(.15, .08, .015), blk, 0, -.06, .095, .15));
  const hood = new THREE.Shape(); hood.moveTo(0, -.1); hood.quadraticCurveTo(.22, -.02, .18, .22); hood.quadraticCurveTo(.08, .4, 0, .44); hood.quadraticCurveTo(-.08, .4, -.18, .22); hood.quadraticCurveTo(-.22, -.02, 0, -.1);
  const hm = part(slab(hood, .02, .004), gd, 0, .08, -.06, -.12); head.add(hm);
  const tex = ctex('serpent-hood', 64, 96, (x, w, h) => { x.fillStyle = '#1a120a'; x.fillRect(0, 0, w, h); x.fillStyle = '#d9a843'; for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(w / 2, 14 + i * 13, 16 - i, 5, 0, 0, 7); x.fill(); } x.fillStyle = '#8a1a14'; x.beginPath(); x.arc(w * .3, 40, 6, 0, 7); x.arc(w * .7, 40, 6, 0, 7); x.fill(); });
  head.add(part(new THREE.PlaneGeometry(.26, .4), TEXM(tex, { side: THREE.DoubleSide }), 0, .24, -.08, -.12, Math.PI, 0));
  const sn = new THREE.Group(); sn.position.set(0, .33, .06); head.add(sn);
  sn.add(tube([[0, -.12, -.06], [0, 0, -.02], [0, .06, .06]], .03, .025, gd, 8));
  put(sn, part(G3.sph(.04, 10, 8), gd, 0, .07, .09)).scale.set(1.2, .7, 1.4);
  for (const s of [-1, 1]) sn.add(part(G3.sph(.009, 6, 5), GLOW(0xd02a14, .9), s * .028, .085, .13));
};
HELMS.raza = (head, st) => {
  // Raza, Fang of the Serpent: a close black helm with gold scales and a snake's head mask over the brow, a black veil below
  const blk = JET(), gd = BGOLD();
  put(head, part(G3.sph(.124, 14, 10, 0, Math.PI * 2, 0, Math.PI * .58), blk, 0, .03, 0)).scale.set(1, 1.05, 1.08);
  for (let r = 0; r < 3; r++) for (let i = -2; i <= 2; i++) head.add(part(G3.box(.03, .012, .02), gd, i * .04, .12 - r * .035, .11 - Math.abs(i) * .015 - r * .005));
  head.add(part(G3.cyl(.098, .085, .1, 14, true, -Math.PI * .45, Math.PI * .9), C(BLK), 0, -.03, 0));
  const fang = new THREE.Group(); fang.position.set(0, .14, .1); head.add(fang);
  put(fang, part(G3.sph(.05, 10, 8), gd, 0, 0, .02)).scale.set(1.2, .6, 1.4);
  for (const s of [-1, 1]) fang.add(part(G3.cone(.01, .07, 4), M(0xf2ead6), s * .025, -.04, .07, Math.PI));
};
HELMS.hasharin = (head, st) => {
  // the Hasharin: wrapped all in black, only a narrow slit for the eyes
  const blk = C(0x0e0c0c);
  put(head, part(G3.sph(.12, 14, 10), blk, 0, .04, .0)).scale.set(.98, 1.08, 1.2);
  head.add(part(G3.box(.11, .02, .02), VOID(), 0, .052, .138));
  for (const s of [-1, 1]) head.add(part(G3.sph(.009, 6, 5), M(0xd8cfb8), s * .032, .052, .145));
  head.add(tube([[0, .02, -.1], [.02, -.1, -.16], [.05, -.25, -.18]], .03, .01, blk, 8));   // the tail of the wrap
};
HELMS.goldenMask = (head, st) => {
  // the Golden King: a full gold face mask, serene and smiling, beneath a tall stepped crown of gold
  const gd = BGOLD();
  const mask = part(G3.sph(.11, 16, 12, -Math.PI * .5, Math.PI, 0, Math.PI), gd, 0, .03, .02); mask.scale.set(.95, 1.12, .9); head.add(mask);
  for (const s of [-1, 1]) head.add(part(G3.box(.04, .008, .01), VOID(), s * .038, .055, .118, 0, 0, s * .2));
  head.add(part(G3.box(.05, .007, .01), M(0x6a4a14), 0, -.03, .118));
  for (let i = 0; i < 3; i++) head.add(part(G3.cyl(.11 - i * .02, .12 - i * .02, .07, 12), gd, 0, .13 + i * .07, -.01));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; head.add(part(G3.cone(.018, .09, 4), gd, Math.sin(a) * .07, .36, Math.cos(a) * .07 - .01)); }
  head.add(part(G3.sph(.03, 8, 6), GLOW(0xc02a1a, .5), 0, .15, .11));
  for (const s of [-1, 1]) head.add(part(G3.box(.04, .16, .015), gd, s * .1, -.04, .03, 0, s * .3, 0));   // lappets
};
HELMS.watcher = (head, st) => {
  // a Watcher of Kârna: a sand-coloured hood over a pale bone mask with black eye holes, an ochre scarf
  const sand = C(0x9a7c50), bone = M(0xcfc2a2, { roughness: .6 }), wrap = C(0x7a5e3a);
  // a deep hood open only at the face, a sand-coloured scarf wound over the lower face, a pale bone mask round the eyes
  put(head, part(G3.sph(.138, 16, 12, Math.PI / 2 + .75, Math.PI * 2 - 1.5, 0, Math.PI * .78), sand, 0, .03, -.012)).scale.set(1, 1.08, 1.1);
  put(head, part(G3.cone(.1, .16, 10), sand, 0, .08, -.15, -1.9)).scale.set(1, 1, .6);
  head.add(part(G3.cyl(.1, .09, .1, 16, true, -Math.PI * .5, Math.PI), wrap, 0, -.035, 0));
  head.add(part(G3.box(.1, .07, .018), wrap, 0, -.005, .1, -.15));
  head.add(part(G3.box(.15, .02, .03), sand, 0, .085, .105));   // the hood's brim shading the eyes
};
HELMS.mahud = (head, st) => {
  // a Mahud Beastmaster: bare head with tight braids, bone plugs, a crest of feathers and ochre paint
  for (let i = 0; i < 7; i++) head.add(part(G3.cyl(.012, .01, .14, 5), M(0x0e0b09), -.08 + i * .027, .1, -.05, -.4));
  for (let i = 0; i < 5; i++) head.add(part(G3.cone(.018, .2, 4), C([0xe8dcc0, 0x8a1a14, 0x2a2a2a][i % 3]), -.05 + i * .025, .2, -.04, -.3 + (i - 2) * .1, 0, (i - 2) * .15));
  for (const s of [-1, 1]) head.add(part(G3.cyl(.012, .012, .05, 6), M(0xe8dcc0), s * .1, .02, .0, 0, 0, Math.PI / 2));
};
HELMS.merchantGuard = (head, st) => {
  // an Abrakhân Merchant Guard: a shaven head with a gold-ringed top-knot and heavy gold earrings
  head.add(part(G3.sph(.04, 8, 6), M(0x0e0b09, { roughness: .8 }), 0, .14, -.04));
  head.add(part(G3.tor(.03, .01), BGOLD(), 0, .14, -.04, Math.PI / 2));
  head.add(tube([[0, .16, -.06], [0, .1, -.16], [0, -.05, -.2]], .025, .008, M(0x0e0b09), 8));
  for (const s of [-1, 1]) head.add(part(G3.tor(.022, .006), BGOLD(), s * .1, -.02, .0, 0, Math.PI / 2, 0));
};
/* the Easterlings: a tall golden bowl drawn to a point, a masked face with angled eye-slits, a skirt of lamellar plates over neck
   and cheeks and two horns of gold sweeping up at the sides; the Black Dragons wear it in black and gold with a dragon crest */
HELMS.easterling = HELMS.eastCaptain = HELMS.kataphrakt = HELMS.blackDragon = HELMS.dragonKnight = HELMS.amdur = (head, st) => {
  const dark = /blackDragon|dragonKnight|amdur/.test(st.helm), mt = dark ? JET() : BGOLD(), trim = dark ? BGOLD() : BRONZE();
  head.add(part(G3.lathe([[.126, -.03], [.13, .04], [.124, .1], [.105, .16], [.07, .21], [.035, .26], [.012, .31], [0, .34]], 16), mt, 0, .02, 0));
  head.add(part(G3.tor(.127, .012), trim, 0, .02, 0, Math.PI / 2));
  // the mask: a plate over the face with two slanting eye-slits and a ridged nose
  const mask = part(G3.cyl(.118, .108, .16, 14, true, -Math.PI * .38, Math.PI * .76), mt, 0, -.02, .0); head.add(mask);
  for (const s of [-1, 1]) head.add(part(G3.box(.045, .012, .02), VOID(), s * .038, .04, .114, 0, 0, s * -.32));
  head.add(part(G3.box(.016, .07, .02), trim, 0, .0, .118));
  // the lamellar skirt over the neck, in rows of little plates
  for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { const a = (i / 11) * Math.PI * 1.3 + Math.PI * .35; head.add(part(G3.box(.035, .06, .01), r ? trim : mt, Math.cos(a) * (.13 + r * .01), -.07 - r * .05, -Math.sin(a) * (.13 + r * .01), 0, a + Math.PI / 2, 0)); }
  if (st.helm === 'blackDragon' || st.helm === 'amdur' || st.helm === 'dragonKnight') {
    // the dragon crest: a jagged spine from brow to nape, gold on black
    for (let i = 0; i < 6; i++) head.add(part(G3.cone(.022, .14 - i * .012, 4), trim, 0, .26 - i * .035, .06 - i * .05, -.6 - i * .15));
    if (st.helm !== 'blackDragon') for (const s of [-1, 1]) head.add(tube([[s * .1, .1, .0], [s * .2, .2, .05], [s * .24, .36, .14], [s * .2, .46, .24]], .025, .006, trim, 10));   // swept horns
    if (st.helm === 'amdur') head.add(part(G3.box(.02, .2, .4), C(0x6a0c0c), 0, .32, -.12, -.3));
  } else {
    for (const s of [-1, 1]) head.add(tube([[s * .11, .12, 0], [s * .18, .22, -.02], [s * .19, .36, -.05]], .022, .006, trim, 8));   // the golden horns
    if (st.helm === 'eastCaptain' || st.helm === 'kataphrakt') head.add(tube([[0, .36, 0], [0, .46, -.1], [0, .38, -.28], [0, .2, -.34]], .035, .015, C(st.helm === 'kataphrakt' ? 0x5a1430 : 0x8a1a14), 10));   // a long plume
  }
};
HELMS.eastPriest = (head, st) => {
  // an Easterling War Priest: a tall gold mitre-helm with a veil of chain over the face and long plum lappets
  const gd = BGOLD();
  head.add(part(G3.lathe([[.12, -.02], [.125, .1], [.115, .22], [.09, .34], [.05, .44], [0, .48]], 14), gd, 0, .03, 0));
  for (let i = 0; i < 14; i++) { const a = (i / 13 - .5) * Math.PI * .9; head.add(part(G3.box(.012, .13, .008), MAIL(), Math.sin(a) * .115, -.02, Math.cos(a) * .115, 0, a, 0)); }
  head.add(part(G3.sph(.03, 8, 6), GLOW(0xa0201a, .6), 0, .2, .118));
  for (const s of [-1, 1]) head.add(part(G3.box(.05, .3, .012), C(PLUM), s * .1, -.12, -.06, .1, 0, s * .15));
};

/* ===================== shields ===================== */
SHIELDS.easterling = SHIELDS.kataEast = sh => {
  // a tall Easterling shield: plum-lacquered, rimmed in gold, a golden sun with curling rays, a pointed gold boss
  const tex = ctex('shield-east', 200, 320, (x, w, h) => {
    x.fillStyle = '#3a1428'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9a843'; x.lineWidth = 12; x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = '#d9a843'; x.beginPath(); x.arc(w / 2, h / 2, 34, 0, 7); x.fill();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.beginPath(); x.moveTo(w / 2 + Math.cos(a) * 36, h / 2 + Math.sin(a) * 36); x.quadraticCurveTo(w / 2 + Math.cos(a + .2) * 60, h / 2 + Math.sin(a + .2) * 60, w / 2 + Math.cos(a + .35) * 70, h / 2 + Math.sin(a + .35) * 70); x.lineWidth = 6; x.strokeStyle = '#d9a843'; x.stroke(); }
    x.fillStyle = '#3a1428'; x.beginPath(); x.arc(w / 2, h / 2, 16, 0, 7); x.fill(); grime(x, w, h, 40, .15);
  });
  const k = new THREE.Shape(), w = .36, H = .6; k.moveTo(-w / 2, H / 2); k.quadraticCurveTo(0, H / 2 + .06, w / 2, H / 2); k.lineTo(w / 2, -H / 2); k.quadraticCurveTo(0, -H / 2 - .06, -w / 2, -H / 2); k.closePath();
  sh.add(part(slab(k, .026, .003), TEXM(tex, { roughness: .45, metalness: .3 }), 0, 0, 0));
  sh.add(part(G3.cone(.045, .1, 8), BGOLD(), 0, 0, .06, Math.PI / 2));
};
SHIELDS.blackDragon = sh => {
  // a Black Dragon shield: black lacquer, a gold rim and a coiling gold dragon
  const tex = ctex('shield-bdragon', 200, 320, (x, w, h) => {
    x.fillStyle = '#0e0c0e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9a843'; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16);
    x.strokeStyle = '#d9a843'; x.lineWidth = 14; x.lineCap = 'round'; x.beginPath(); x.moveTo(w * .3, h * .82); x.bezierCurveTo(w * .95, h * .7, w * .05, h * .4, w * .7, h * .22); x.stroke();
    x.fillStyle = '#d9a843'; x.beginPath(); x.moveTo(w * .7, h * .14); x.lineTo(w * .86, h * .22); x.lineTo(w * .7, h * .3); x.closePath(); x.fill();
    x.fillStyle = '#c02a1a'; x.beginPath(); x.arc(w * .72, h * .21, 4, 0, 7); x.fill(); grime(x, w, h, 40, .15);
  });
  const k = new THREE.Shape(), w = .36, H = .6; k.moveTo(-w / 2, H / 2); k.lineTo(w / 2, H / 2); k.lineTo(w / 2, -H * .25); k.lineTo(0, -H / 2); k.lineTo(-w / 2, -H * .25); k.closePath();
  sh.add(part(slab(k, .026, .003), TEXM(tex, { roughness: .4, metalness: .35 }), 0, 0, 0));
};

/* ===================== banners ===================== */
BANNERS.harad = (x, w, h) => {
  // Harad: a red field, a black serpent coiled down it, a border of gold
  x.fillStyle = '#7a1a12'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9a843'; x.lineWidth = 6; x.strokeRect(6, 6, w - 12, h - 12);
  x.strokeStyle = '#120c0a'; x.lineWidth = 14; x.lineCap = 'round'; x.beginPath(); x.moveTo(w * .5, h * .86); x.bezierCurveTo(w * 1.05, h * .7, w * -.05, h * .45, w * .55, h * .25); x.stroke();
  x.fillStyle = '#120c0a'; x.beginPath(); x.ellipse(w * .58, h * .2, 15, 10, -.4, 0, 7); x.fill();
  x.fillStyle = '#d9a843'; x.beginPath(); x.arc(w * .62, h * .18, 3, 0, 7); x.fill();
};
BANNERS.serpent = (x, w, h) => {
  // the Serpent Banner of Suladân: black, a great gold serpent rearing with spread hood, red eyes
  x.fillStyle = '#120e0c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8a1a14'; x.lineWidth = 8; x.strokeRect(5, 5, w - 10, h - 10);
  x.fillStyle = '#d9a843'; x.beginPath(); x.moveTo(w / 2, h * .2); x.quadraticCurveTo(w * .9, h * .26, w * .7, h * .5); x.lineTo(w * .58, h * .9); x.lineTo(w * .42, h * .9); x.lineTo(w * .3, h * .5); x.quadraticCurveTo(w * .1, h * .26, w / 2, h * .2); x.fill();
  x.fillStyle = '#120e0c'; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(w / 2, h * (.36 + i * .1), 10 - i, 3, 0, 0, 7); x.fill(); }
  x.fillStyle = '#d02a14'; x.beginPath(); x.arc(w * .43, h * .28, 4, 0, 7); x.arc(w * .57, h * .28, 4, 0, 7); x.fill();
};
BANNERS.golden = (x, w, h) => {
  // the Golden King: a field of gold with a red sun and his crown
  x.fillStyle = '#c9982e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#6a1a10'; x.lineWidth = 8; x.strokeRect(6, 6, w - 12, h - 12);
  x.fillStyle = '#8a1a14'; x.beginPath(); x.arc(w / 2, h * .55, 26, 0, 7); x.fill();
  for (let i = 0; i < 5; i++) x.fillRect(w * .3 + i * w * .1, h * .2, w * .06, h * .1); x.fillRect(w * .3, h * .3, w * .46, h * .04);
};
BANNERS.easterling = (x, w, h) => {
  // the Easterlings: plum and gold, a golden sun over crossed blades
  x.fillStyle = '#3a1428'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9a843'; x.lineWidth = 7; x.strokeRect(6, 6, w - 12, h - 12);
  x.fillStyle = '#d9a843'; x.beginPath(); x.arc(w / 2, h * .38, 22, 0, 7); x.fill();
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; x.beginPath(); x.moveTo(w / 2 + Math.cos(a) * 24, h * .38 + Math.sin(a) * 24); x.lineTo(w / 2 + Math.cos(a + .1) * 38, h * .38 + Math.sin(a + .1) * 38); x.lineWidth = 4; x.strokeStyle = '#d9a843'; x.stroke(); }
  x.lineWidth = 6; x.beginPath(); x.moveTo(w * .25, h * .9); x.lineTo(w * .75, h * .6); x.moveTo(w * .75, h * .9); x.lineTo(w * .25, h * .6); x.stroke();
};

/* ===================== weapons and wargear ===================== */
function scimitar(st) {
  // a curved Haradrim blade: the edge sweeps back to a broad point, a gold guard
  const g = new THREE.Group();
  const b = new THREE.Shape(); b.moveTo(-.022, 0); b.quadraticCurveTo(-.03, .32, .1, .54); b.quadraticCurveTo(.09, .34, .028, 0); b.closePath();
  g.add(part(slab(b, .008, .002), st, 0, .06, .0, 0, Math.PI / 2, 0));
  g.add(part(G3.box(.03, .02, .13), BGOLD(), 0, .05, 0)); g.add(part(G3.cyl(.015, .015, .1, 6), DLEATHER(), 0, -.01, 0));
  g.add(part(G3.sph(.02, 6, 5), BGOLD(), 0, -.065, 0));
  return g;
}
ARMS.scimitar = (hand, off, up, gear) => {
  const st = M(0xc4cad1, { map: steelTex(), metalness: .85, roughness: .3 });
  hand.add(scimitar(st));
  if (gear.dualBlade && !gear.shield && !gear.bow) { const b2 = scimitar(st); b2.rotation.set(.3, 0, .25); off.add(b2); }
};
ARMS.halberd = (hand) => {
  // the Easterling halberd: a long black shaft, a broad curved glaive blade with a back spike, a gold collar and a red tassel
  const sp = new THREE.Group(); sp.rotation.x = .12; sp.position.y = -.3; hand.add(sp);
  sp.add(part(G3.cyl(.018, .02, 2.5, 8), M(0x1a1412, { roughness: .6 }), 0, .9, 0));
  const bl = new THREE.Shape(); bl.moveTo(0, 0); bl.lineTo(.09, .03); bl.quadraticCurveTo(.16, .25, .02, .5); bl.quadraticCurveTo(.03, .25, 0, .2); bl.closePath();
  sp.add(part(slab(bl, .01, .002), M(0xc4cad1, { map: steelTex(), metalness: .85, roughness: .3 }), 0, 2.05, 0, 0, Math.PI / 2, 0));
  sp.add(part(G3.cone(.015, .12, 4), BLACKIRON(), 0, 2.15, -.07, -Math.PI / 2));
  sp.add(part(G3.cyl(.03, .03, .06, 8), BGOLD(), 0, 2.03, 0));
  sp.add(part(G3.cone(.03, .14, 6), C(0x8a1a14), 0, 1.96, -.02, Math.PI));
};
ARMS.durtuz = (hand) => {
  // Durtuz, the Silver Falchion: a long broad curved blade of bright silver that glints with light, a black and gold hilt
  const b = new THREE.Shape(); b.moveTo(-.03, 0); b.quadraticCurveTo(-.06, .45, .09, .78); b.quadraticCurveTo(.1, .4, .035, 0); b.closePath();
  hand.add(part(slab(b, .01, .003), M(0xf4f6fa, { metalness: .95, roughness: .12, emissive: 0x6a7a9a, emissiveIntensity: .35 }), 0, .07, 0, 0, Math.PI / 2, 0));
  hand.add(part(G3.box(.16, .025, .035), BGOLD(), 0, .06, 0)); hand.add(part(G3.cyl(.016, .016, .2, 6), JET(), 0, -.06, 0));
};
ARMS.throne = (hand, off, up) => {
  // the Golden Throne: a gilded chair back with a sunburst behind him and the Golden King's banner standard on it
  const g = new THREE.Group(); g.position.set(0, -.28, -.4); up.add(g);
  const gd = BGOLD();
  g.add(part(G3.box(.8, 1.0, .08), gd, 0, .5, 0));
  for (let i = 0; i < 12; i++) { const a = (i / 11 - .5) * Math.PI; g.add(part(G3.cone(.05, .38, 4), gd, Math.sin(a) * .42, 1.0 + Math.cos(a) * .42, -.02, 0, 0, -a)); }
  g.add(part(G3.sph(.13, 12, 8), GLOW(0xc02a1a, .35), 0, 1.0, .05));
  for (const s of [-1, 1]) { g.add(part(G3.box(.1, .6, .5), gd, s * .42, .0, .25)); g.add(part(G3.sph(.08, 8, 6), gd, s * .42, .32, .48)); }
};
/* the barding of the Kataphrakts: a gold chanfron with a spike, a crinet of lamellar down the neck and a long plum caparison
   covered in rows of gold scales; the Black Dragon Knights ride in black and gold */
BARDING.east = BARDING.dragon = (g, st) => {
  const dark = st.barding === 'dragon', mt = dark ? JET() : BGOLD(), trim = dark ? BGOLD() : BRONZE();
  const tex = ctex('bard-' + st.barding, 128, 64, (x, w, h) => {
    x.fillStyle = dark ? '#0e0c0e' : '#3a1428'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 11; r++) for (let i = 0; i < 26; i++) { x.fillStyle = dark ? (r % 2 ? '#2a2628' : '#1a1618') : (r % 2 ? '#c99a3a' : '#a87a2a'); x.beginPath(); x.ellipse(i * 5 + (r % 2) * 2.5, r * 5 + 3, 2.2, 2.9, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(i * 5 + (r % 2) * 2.5 - 2, r * 5 + 5.4, 4, .8); }
    x.fillStyle = dark ? '#d9a843' : '#d9a843'; x.fillRect(0, h - 8, w, 4);
  });
  const cap = part(G3.cyl(.3, .35, .44, 16, true), TEXM(tex, { side: THREE.DoubleSide, roughness: .5, metalness: .5 }), 0, .82, -.04); cap.scale.set(.94, 1, 1.72); g.add(cap);
  g.add(part(G3.box(.12, .34, .06), mt, 0, 1.5, .98, 1.1));
  g.add(part(G3.cone(.025, .2, 5), trim, 0, 1.68, .9, -.3));
  for (let i = 0; i < 5; i++) g.add(part(G3.box(.14 - i * .01, .06, .1), i % 2 ? trim : mt, 0, 1.58 - i * .07, .74 - i * .06, .65));
  g.add(part(G3.cone(.05, .2, 6), C(dark ? 0x6a0c0c : 0x8a1a14), 0, 1.72, .7, -.6));
};
ARMS.veilBow = () => {};

/* ===================== the styles of Harad ===================== */
Object.assign(STYLES, {
  haradrim:        { scimitar: 1, skin: 0x6a4630, body: 0x4e100c, tabard: RED, straps: 1, legs: BLK, boots: 0x2a1a10, helm: 'haradWrap', hair: 0x0e0b09, sash: 0xb08a3a, bracers: 1, trim: 0xd9a843, horseCloth: RED },
  haradRaider:     { scimitar: 1, skin: 0x6a4630, body: RED, tabard: 0x2a1410, legs: BLK, boots: 0x2a1a10, helm: 'haradWrap', hair: 0x0e0b09, bracers: 1, cape: RED, lining: BLK, horseCloth: RED },
  haradChieftain:  { scimitar: 1, skin: 0x5e3e2a, body: RED, tabard: BLK, legs: BLK, boots: 0x1e140c, helm: 'haradChief', hair: 0x0e0b09, bracers: 1, mail: 1, cape: DRED, lining: 0xb08a3a, gilt: 1 },
  haradCommander:  { scimitar: 1, skin: 0x5e3e2a, body: RED, tabard: BLK, legs: BLK, boots: 0x1e140c, helm: 'haradCommander', hair: 0x0e0b09, bracers: 1, mail: 1, cape: RED, lining: BLK, gilt: 1 },
  haradKing:       { scimitar: 1, skin: 0x5a3a28, body: 'metal', tabard: RED, legs: BLK, boots: 0x1e140c, helm: 'haradKing', hair: 0x0e0b09, trim: 0xd9a843, cape: 0x1a0e0a, lining: RED, gilt: 1, horseCloth: RED },
  haradTaskmaster: { scimitar: 1, skin: 0x5a3a28, body: 'skin', tabard: DRED, legs: BLK, boots: 0x1e140c, helm: 'haradWrap', wrap: 0x2a1410, veil: DRED, hair: 0x0e0b09, bareArms: 1, straps: 1, bracers: 1 },
  raza:            { scimitar: 1, skin: 0x5a3a28, body: 'dark', tabard: BLK, legs: BLK, boots: 0x120c08, helm: 'raza', hair: 0x0e0b09, mail: 1, plates: 1, cape: BLK, lining: 0xb08a3a, gilt: 1 },
  hasharin:        { scimitar: 1, skin: 0x5a3a28, body: 0x100e0e, tabard: 0x100e0e, legs: 0x0e0c0c, boots: 0x0a0808, helm: 'hasharin', hair: 0x0e0b09, sash: 0x5a0c0c, straps: 1, bracers: 1 },
  suladan:         { scimitar: 1, skin: 0x5a3a28, body: 'metal', tabard: BLK, legs: BLK, boots: 0x120c08, helm: 'serpentHood', hair: 0x0e0b09, trim: 0xd9a843, cape: RED, lining: BLK, gilt: 1, pauldron: 1, horseCloth: BLK },
  goldenKing:      { skin: 0x6a4630, robe: 0xb8861e, body: 0xb8861e, tabard: 0xb8861e, legs: 0xb8861e, sash: RED, helm: 'goldenMask', hair: 0x0e0b09, cape: RED, lining: 0xd9a843, figScale: 1.18, figWide: 1.35 },
  merchantGuard:   { scimitar: 1, skin: 0x6a4630, body: 'skin', tabard: 0xb8861e, legs: 0x2a1a10, boots: 0x1e140c, helm: 'merchantGuard', hair: 0x0e0b09, bareArms: 1, straps: 1, bracers: 1, sash: RED, torc: 1, figScale: 1.06, figWide: 1.12 },
  watcher:         { scimitar: 1, skin: 0x6a4630, body: 0xa88a5c, tabard: 0x8a6a3e, legs: 0x6a5232, boots: 0x3a2a1a, helm: 'watcher', hair: 0x0e0b09, sash: 0x8a2a1a, bracers: 1, cape: 0xa88a5c, lining: 0x6a5232 },
  mahud:           { skin: 0x3a2618, body: 'skin', tabard: 0xc8a05a, legs: 0x6a3a1a, boots: 0x2a1a10, helm: 'mahud', hair: 0x0e0b09, bareArms: 1, straps: 1, woad: 0xb0602a, torc: 1, fur: 0x8a6a3e, furCollar: 1 },
  mumakLeader:     { scimitar: 1, skin: 0x5a3a28, body: 'metal', tabard: RED, legs: BLK, boots: 0x1e140c, helm: 'haradKing', hair: 0x0e0b09, trim: 0xd9a843, cape: 0xb08a3a, lining: RED, gilt: 1, pauldron: 1 },
  /* ===================== the Easterlings ===================== */
  easterling:      { skin: 0xb08a66, body: 'elfgold', tabard: PLUM, legs: DPLUM, boots: 0x1a1214, helm: 'easterling', hair: 0x0e0b09, trim: 0xd9a843, horseCloth: PLUM },
  eastCaptain:     { barding: 'east', skin: 0xb08a66, body: 'elfgold', tabard: PLUM, legs: DPLUM, boots: 0x1a1214, helm: 'eastCaptain', hair: 0x0e0b09, trim: 0xd9a843, cape: PLUM, lining: 0xd9a843, pauldron: 1 },
  kataphrakt:      { barding: 'east', skin: 0xb08a66, body: 'elfgold', tabard: PLUM, legs: DPLUM, boots: 0x1a1214, helm: 'kataphrakt', hair: 0x0e0b09, trim: 0xd9a843, horseCloth: PLUM },
  kataphraktCaptain: { barding: 'east', skin: 0xb08a66, body: 'elfgold', tabard: PLUM, legs: DPLUM, boots: 0x1a1214, helm: 'eastCaptain', hair: 0x0e0b09, trim: 0xd9a843, cape: PLUM, lining: 0xd9a843, pauldron: 1, horseCloth: PLUM },
  eastPriest:      { skin: 0xb08a66, robe: PLUM, body: PLUM, tabard: PLUM, legs: PLUM, sash: 0xd9a843, helm: 'eastPriest', hair: 0x0e0b09, cape: 0x1a0c16, lining: 0xd9a843, horseCloth: PLUM },
  blackDragon:     { skin: 0xb08a66, body: 'dark', tabard: 0x0e0c0e, legs: 0x0e0c0e, boots: 0x0a0809, helm: 'blackDragon', hair: 0x0e0b09, plates: 1, mail: 1, ironArms: 1, gilt: 1, cape: 0x0e0c0e, lining: 0x6a0c0c },
  dragonKnight:    { barding: 'dragon', skin: 0xb08a66, body: 'dark', tabard: 0x0e0c0e, legs: 0x0e0c0e, boots: 0x0a0809, helm: 'dragonKnight', hair: 0x0e0b09, plates: 1, mail: 1, ironArms: 1, gilt: 1, pauldron: 1, cape: 0x5a0c0c, lining: 0x0e0c0e, horseCloth: 0x0e0c0e },
  amdur:           { barding: 'dragon', skin: 0xb08a66, body: 'dark', tabard: 0x0e0c0e, legs: 0x0e0c0e, boots: 0x0a0809, helm: 'amdur', hair: 0x0e0b09, plates: 1, mail: 1, ironArms: 1, gilt: 1, pauldron: 1, cape: 0x0e0c0e, lining: 0xd9a843, horseCloth: 0x0e0c0e }
});
}
