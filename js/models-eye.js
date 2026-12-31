/* War Table – figures for the Army of the Great Eye: the Great Beast of Gorgoroth, siege engines and their crews,
   the named Ringwraiths, Gothmog, Shelob, the Black Guard of Barad-dûr, Mordor Uruk-hai and the Black Númenóreans.
   Loaded after models-mordor.js; uses its helpers (C, HIDE, IRON, BLACKIRON, RUST, GLOW, VOID, tube, tatters, eyeOf). */
{
const { lerp3, C, HIDE, IRON, BLACKIRON, RUST, GLOW, VOID, tube, tri, tatters, eyeOf, ringwraith, GHOST } = window.MORDOR3D;

/* ===================== the Great Beast of Gorgoroth ===================== */
/* A War Beast: a hulking grey brute with an iron-masked, horned head and a fighting tower on its back full of Orc archers.
   The number of archers shown follows the Howdah's Wounds; a destroyed Howdah is drawn as wreckage. */
FIGS.greatBeast = m => {
  const g = new THREE.Group();
  const hide = HIDE(0x57534d, { roughness: .78 }), hideD = HIDE(0x403c37, { roughness: .82 }), belly = HIDE(0x6e665a, { roughness: .8 });
  const horn = M(0xcfc2a2, { roughness: .5 }), ap = M(0x2e2b29, { map: steelTex(), metalness: .76, roughness: .42 }), rust = RUST();
  const wood = M(0x4a3524, { map: leatherTex(), roughness: .9 }), woodD = M(0x33251a, { map: leatherTex(), roughness: .92 }), rope = M(0x6a5a3e, { roughness: .9 });
  // the body: a deep barrel, a high hump over the shoulders and folds of hide hanging down the flanks
  put(g, part(G3.sph(.72, 18, 14), hide, 0, 1.38, -.15)).scale.set(1.1, .92, 1.4);
  put(g, part(G3.sph(.66, 16, 12), hide, 0, 1.6, .45)).scale.set(1.18, 1, 1.0);
  for (let i = 0; i < 6; i++) g.add(part(G3.cone(.07, .3 - Math.abs(i - 1.5) * .03, 5), horn, 0, 2.2 - i * .02, .78 - i * .1, -.5));   // bony ridge over the hump
  put(g, part(G3.sph(.6, 14, 10), belly, 0, 1.02, -.05)).scale.set(1.08, .72, 1.4);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) put(g, part(G3.tor(.5 - i * .02, .03), hideD, s * (.5 + i * .02), 1.2, -.55 + i * .3, 0, Math.PI / 2, 0)).scale.set(1, .55, 1);
  // legs: four thick columns, the front pair longer, with heavy splayed toes and black claws
  const legs = [[.6, .62, 1.4], [-.6, .62, 1.4], [.58, -.82, 1.2], [-.58, -.82, 1.2]];
  for (const [x, z, top] of legs) {
    const knee = [x * 1.08, top * .5, z + (z > 0 ? .1 : -.05)];
    g.add(limb([x * .9, top, z], knee, .34, hide, .28));
    g.add(limb(knee, [x * 1.05, .14, z + .06], .27, hideD, .28));
    put(g, part(G3.sph(.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), hideD, x * 1.05, .02, z + .1)).scale.set(1, .6, 1.15);
    for (let k = -1; k <= 1; k++) g.add(part(G3.cone(.055, .16, 5), M(0x161412, { roughness: .4 }), x * 1.05 + k * .15, .07, z + .38, Math.PI / 2 + .2));
    g.add(part(G3.tor(.29, .03), rust, x * 1.07, .62, z + .02, Math.PI / 2));   // iron leg rings
  }
  // the head: low and massive, under an iron mask; two great horns sweep forward and up, tusks below
  const head = new THREE.Group(); head.position.set(0, 1.25, 1.3); head.scale.setScalar(1.25); g.add(head);
  put(head, part(G3.sph(.4, 14, 12), hide, 0, 0, 0)).scale.set(1.05, .85, 1.1);
  put(head, part(G3.sph(.3, 12, 10), belly, 0, -.18, .32)).scale.set(1, .7, 1.1);
  for (let i = 0; i < 9; i++) head.add(part(G3.cone(.02, .07, 4), horn, -.16 + i * .04, -.26, .58, Math.PI));
  head.add(part(G3.box(.3, .06, .12), M(0x3a1410, { roughness: .6 }), 0, -.3, .52));
  // the iron mask: brow plate, nasal ridge of spikes, cheek plates
  put(head, part(G3.sph(.42, 14, 10, 0, Math.PI * 2, 0, Math.PI * .45), ap, 0, .02, .05)).scale.set(1.04, .9, 1.16);
  head.add(part(G3.box(.12, .1, .5), ap, 0, .18, .3, -.2));
  for (let i = 0; i < 4; i++) head.add(part(G3.cone(.04, .16 - i * .02, 5), ap, 0, .27 - i * .02, .45 - i * .14, -.5));
  for (const s of [-1, 1]) {
    head.add(part(G3.box(.06, .28, .36), ap, s * .38, -.05, .12, 0, s * .2, 0));
    head.add(part(G3.sph(.035, 8, 6), GLOW(0xe07a1a, .9), s * .28, .06, .38));
    head.add(part(G3.box(.1, .025, .03), VOID(), s * .28, .1, .4, 0, 0, s * .3));
    // the great horns, banded with iron
    const hp = [[s * .3, .15, .15], [s * .62, .3, .3], [s * .78, .62, .55], [s * .7, .9, .9]];
    head.add(tube(hp, .12, .025, horn, 14));
    for (let k = 1; k < 3; k++) head.add(part(G3.tor(.09 - k * .02, .018), rust, ...hp[k], 0, s * .6, 0));
    head.add(tube([[s * .18, -.22, .38], [s * .26, -.4, .58], [s * .2, -.32, .82]], .06, .015, horn, 10));   // tusks
    for (let k = 0; k < 3; k++) head.add(part(G3.tor(.06, .012), rust, s * .44, -.18 - k * .06, -.05, 0, Math.PI / 2, 0));   // chain links from the jaw
  }
  // a short, thick tail
  g.add(tube([[0, 1.4, -.95], [0, 1.15, -1.25], [.1, .8, -1.38], [.16, .55, -1.3]], .14, .04, hide, 10));
  // armour on the flanks and a chain harness holding up the tower
  for (const s of [-1, 1]) {
    const pl = part(G3.cyl(.68, .68, .9, 18, true, s > 0 ? Math.PI * .1 : Math.PI * 1.1, Math.PI * .8), ap, 0, 1.45, .45, 0, 0, 0); pl.scale.set(1, 1, 1.2); g.add(pl);
    for (let i = 0; i < 3; i++) g.add(part(G3.cone(.05, .22, 5), ap, s * .82, 1.62 - i * .22, .5, 0, 0, -s * Math.PI / 2));
    g.add(tube([[s * .5, 2.1, .45], [s * .75, 1.4, .4], [s * .55, .9, .35]], .025, .025, rust, 12));
    g.add(tube([[s * .5, 2.1, -.5], [s * .75, 1.4, -.5], [s * .55, .9, -.45]], .025, .025, rust, 12));
  }
  // the fighting tower: a plank floor on cross-beams, walls of rough boards with spiked tops, corner posts and the Eye of Sauron
  const how = new THREE.Group(); how.position.set(0, 2.08, -.05); g.add(how);
  const hw = m.howdah ? m.howdah.w : 9, hMax = m.howdah ? m.howdah.wMax || 9 : 9, broken = hw <= 0;
  how.add(part(G3.box(1.36, .1, 1.5), wood, 0, 0, 0));
  for (const z of [-.55, 0, .55]) how.add(part(G3.box(1.5, .08, .1), woodD, 0, -.08, z));
  const eyeTex = ctex('howdah-eye', 128, 128, (x, w, h) => { x.fillStyle = '#2a1d14'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) { x.fillStyle = `rgba(90,60,38,${.3 + rnd() * .3})`; x.fillRect(i * w / 5 + 1, 0, w / 5 - 2, h); } eyeOf(x, w / 2, h / 2, w * .34, h * .15); grime(x, w, h, 40, .2); });
  const walls = [[0, .74, 1.36, 0], [0, -.74, 1.36, 0], [.67, 0, 1.5, Math.PI / 2], [-.67, 0, 1.5, Math.PI / 2]];
  walls.forEach(([x, z, L, ry], i) => {
    if (broken && i % 2) return;   // wreckage: half the walls are gone
    const H = broken ? .18 : .42;
    const wl = part(G3.box(L, H, .06), i === 0 ? TEXM(eyeTex, { roughness: .9 }) : wood, x, H / 2 + .05, z, 0, ry, 0); g.userData.noop = 1; how.add(wl);
    if (!broken) for (let k = 0; k < 6; k++) { const t = (k + .5) / 6 - .5, px = x + Math.cos(ry) * t * L, pz = z - Math.sin(ry) * t * L; how.add(part(G3.cone(.03, .16, 4), woodD, px, H + .12, pz)); }
  });
  if (!broken) for (const [x, z] of [[.67, .74], [-.67, .74], [.67, -.74], [-.67, -.74]]) { how.add(part(G3.cyl(.05, .06, .9, 6), woodD, x, .4, z)); how.add(part(G3.cone(.06, .22, 5), ap, x, .96, z)); }
  if (!broken) {
    // a tall banner pole at the back with a black flag and the Red Eye
    how.add(part(G3.cyl(.03, .035, 1.9, 6), woodD, -.5, .95, -.62));
    const fl = part(G3.box(.6, .8, .02), TEXM(bannerTex('mordor'), { side: THREE.DoubleSide }), -.18, 1.45, -.62); how.add(fl);
    how.add(part(G3.box(.7, .04, .04), woodD, -.18, 1.86, -.62));
    // the Orc archers: as many as the Howdah has Wounds to spare (each two Wounds lost, one fewer)
    const n = Math.max(1, Math.round(6 * hw / hMax)), spots = [[.42, -.05], [-.42, -.05], [.38, -.5], [-.35, -.48], [0, -.3], [.1, .3]];
    for (let i = 0; i < n; i++) {
      const o = humanoid(STYLES.mordorOrc, { scale: .82, wide: .95, styleName: 'mordorOrc' }); o.position.set(spots[i][0], .05, spots[i][1]);
      o.rotation.y = spots[i][0] > .2 ? .7 : spots[i][0] < -.2 ? -.7 : 0;
      arm(o, { bow: 1, bowCol: 0x3a2a1e, fletch: 0x2a2420, pose: i + 3 }); how.add(o);
    }
  } else {
    for (let i = 0; i < 5; i++) how.add(part(G3.box(.5 + rnd() * .3, .04, .08), woodD, -.4 + i * .2, .12 + rnd() * .1, -.3 + rnd() * .6, rnd() * .4, rnd() * 3, rnd() * .6));
  }
  return g;
};

/* ===================== Orc and Uruk-hai styles of the Great Eye ===================== */
Object.assign(STYLES, {
  // the Great Beast's Orc Commander: plate on the shoulders, a red cloak and the crested Mordor helm, a long war-spear
  beastCommander: { skin: 0x6c6553, body: 'dark', tabard: 0x5a1610, legs: 0x2a241e, boots: 0x161311, helm: 'mordorCrest', hair: 0x111111, hunch: .26, orc: 1, pauldron: 1, plates: 1, ironArms: 1, cape: 0x5a120c, lining: 0x2a0c08 }
});

/* ===================== Siege Engines of Mordor ===================== */
FIGS.catapult = m => {
  // the Mordor War Catapult: a long black-timbered frame bound in iron, a great throwing arm drawn back to its cup,
  // a spiked iron prow with the Eye at the front and a pile of boulders at hand
  const g = new THREE.Group();
  const wood = M(0x3a2a1e, { map: leatherTex(), roughness: .9 }), woodL = M(0x4e3a28, { map: leatherTex(), roughness: .9 }), ir = BLACKIRON(), rust = RUST(), rope = M(0x5a4a32, { roughness: .95 });
  for (const s of [-1, 1]) {
    g.add(part(G3.box(.22, .24, 3.6), wood, s * .85, .2, 0));                    // the side beams
    for (const z of [-1.4, 0, 1.4]) g.add(part(G3.box(.26, .05, .28), ir, s * .85, .34, z));
    // the A-frame uprights that hold the axle
    g.add(limb([s * .85, .3, -.55], [s * .72, 2.05, .1], .1, woodL)); g.add(limb([s * .85, .3, .85], [s * .72, 2.05, .1], .1, woodL));
    g.add(part(G3.sph(.13, 8, 6), ir, s * .72, 2.05, .1));
    g.add(part(G3.cyl(.07, .07, .18, 8), ir, s * .62, 2.05, .1, 0, 0, Math.PI / 2));
    // wheels of solid planks
    for (const z of [-1.25, 1.25]) { g.add(part(G3.cyl(.36, .36, .16, 14), woodL, s * 1.05, .36, z, 0, 0, Math.PI / 2)); g.add(part(G3.tor(.36, .035), ir, s * 1.14, .36, z, 0, Math.PI / 2, 0)); g.add(part(G3.cyl(.08, .08, .2, 8), ir, s * 1.12, .36, z, 0, 0, Math.PI / 2)); }
  }
  for (const z of [-1.6, -.4, .6, 1.6]) g.add(part(G3.box(1.9, .16, .2), wood, 0, .22, z));
  g.add(part(G3.box(1.6, .12, 1.0), woodL, 0, .36, -1.05));          // the loading platform
  g.add(part(G3.cyl(.1, .1, 1.5, 10), ir, 0, 2.05, .1, 0, 0, Math.PI / 2));   // axle
  // the torsion skein of twisted rope round the axle
  g.add(part(G3.cyl(.2, .2, .6, 12), rope, 0, 2.05, .1, 0, 0, Math.PI / 2));
  for (let i = 0; i < 5; i++) g.add(part(G3.tor(.2, .02), ir, -.25 + i * .125, 2.05, .1, 0, Math.PI / 2, 0));
  // the throwing arm, drawn back with its cup by the loading platform, and a boulder in the cup
  const arm = new THREE.Group(); arm.position.set(0, 2.05, .1); arm.rotation.x = -.62; g.add(arm);
  arm.add(part(G3.box(.22, .24, 2.4), M(0x5e4630, { map: leatherTex(), roughness: .85 }), 0, 0, -1.1));
  for (const z of [-.3, -1.0, -1.7]) arm.add(part(G3.box(.22, .24, .07), ir, 0, 0, z));
  arm.add(part(G3.cone(.06, .3, 5), ir, 0, 0, 1.0 - .8, -Math.PI / 2));
  const cup = part(G3.sph(.34, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), ir, 0, .16, -2.3, Math.PI); cup.scale.set(1, .55, 1); arm.add(cup);
  put(arm, part(G3.sph(.28, 10, 8), M(0x5a5650, { roughness: .95 }), 0, .32, -2.3)).scale.set(1, .85, 1);
  // the spiked iron prow and the Eye of Sauron on it
  const eye = ctex('catapult-eye', 128, 96, (x, w, h) => { x.fillStyle = '#1a1412'; x.fillRect(0, 0, w, h); eyeOf(x, w / 2, h / 2, w * .32, h * .2); grime(x, w, h, 30, .2); });
  g.add(part(G3.box(1.9, .7, .08), ir, 0, .62, 1.78, -.25));
  g.add(part(new THREE.PlaneGeometry(1.0, .55), TEXM(eye), 0, .64, 1.83, -.25));
  for (let i = 0; i < 7; i++) g.add(part(G3.cone(.05, .36, 5), ir, -.84 + i * .28, .95, 1.86, -.4));
  for (const s of [-1, 1]) g.add(part(G3.cone(.07, .5, 5), ir, s * .85, .22, 2.0, Math.PI / 2));
  // a black banner on a pole at the back corner, with the Eye
  g.add(part(G3.cyl(.03, .035, 2.6, 6), wood, -.95, 1.5, -1.7));
  g.add(part(G3.box(.55, .75, .02), TEXM(bannerTex('mordor'), { side: THREE.DoubleSide }), -.65, 2.35, -1.7));
  // ammunition: a heap of boulders beside the frame
  for (let i = 0; i < 6; i++) put(g, part(G3.sph(.2 + (i % 3) * .03, 9, 7), M(0x5a5650, { roughness: .95 }), 1.35 + (i % 2) * .3, .2 + Math.floor(i / 3) * .25, -.6 + (i % 3) * .3)).scale.set(1, .85, 1);
  if (m.ammo && m.ammo.flame) for (let i = 0; i < 3; i++) g.add(part(G3.cone(.08, .3, 6), GLOW(i % 2 ? 0xffb347 : 0xff6a14, 1.3), 1.5 + (i - 1) * .15, .65, -.3, 0, 0, (i - 1) * .3));
  if (m.ammo && m.ammo.heads) { const bone = M(0xd5c9ab, { roughness: .6 }); for (let i = 0; i < 4; i++) { const sk = part(G3.sph(.09, 8, 6), bone, -1.35 - (i % 2) * .18, .12, -.4 + i * .18); sk.scale.set(.9, 1, 1.1); g.add(sk); g.add(part(G3.sph(.02, 5, 4), VOID(), -1.35 - (i % 2) * .18 + .05, .14, -.4 + i * .18 + .05)); } }
  g.scale.setScalar(.95);
  return g;
};
FIGS.bombBarrel = () => {   // the Demolition Charge, while its sculpted model loads: a spiked iron ball
  const g = new THREE.Group(), ir = BLACKIRON();
  g.add(part(G3.sph(.36, 14, 10), ir, 0, .42, 0));
  for (let i = 0; i < 6; i++) g.add(part(G3.cone(.05, .16, 5), ir, Math.sin(i * Math.PI / 3) * .4, .42, Math.cos(i * Math.PI / 3) * .4, 0, 0, 0));
  return g;
};
FIGS.siegeBow = m => {
  // the Mordor Siege Bow: a huge iron-limbed bow on a squat wooden stock and trestle, loaded with a barbed bolt
  const g = new THREE.Group();
  const wood = M(0x3a2a1e, { map: leatherTex(), roughness: .9 }), woodL = M(0x4e3a28, { map: leatherTex(), roughness: .9 }), ir = BLACKIRON(), rust = RUST();
  // trestle legs
  for (const s of [-1, 1]) { g.add(limb([s * .45, .05, -.45], [0, .62, -.1], .05, wood)); g.add(limb([s * .45, .05, .35], [0, .62, .05], .05, wood)); }
  g.add(part(G3.box(.12, .1, .3), ir, 0, .64, 0));
  // the stock, tilted up a little
  const st = new THREE.Group(); st.position.set(0, .72, 0); st.rotation.x = -.12; g.add(st);
  st.add(part(G3.box(.18, .14, 1.6), woodL, 0, 0, -.05));
  for (const z of [-.6, 0, .55]) st.add(part(G3.box(.22, .17, .05), ir, 0, 0, z));
  // the bow: two curving iron limbs
  for (const s of [-1, 1]) {
    st.add(tube([[s * .06, .06, .7], [s * .4, .08, .66], [s * .68, .1, .5], [s * .82, .12, .3]], .04, .018, ir, 12));
    st.add(part(G3.cone(.025, .12, 4), rust, s * .84, .12, .25, Math.PI / 2));
  }
  // the string drawn back to the trigger, and the bolt
  const str = M(0xb8ad94, { roughness: .8 });
  for (const s of [-1, 1]) st.add(limb([s * .82, .12, .3], [0, .1, -.45], .008, str));
  st.add(part(G3.cyl(.022, .022, 1.35, 6), M(0x3a2a1a, { roughness: .8 }), 0, .1, .2, Math.PI / 2));
  st.add(part(G3.cone(.05, .2, 4), ir, 0, .1, .95, Math.PI / 2));
  for (const s of [-1, 1]) st.add(part(G3.box(.005, .08, .16), C(0x6a1a10), s * .03, .1, -.38));
  st.add(part(G3.box(.06, .16, .06), ir, 0, -.1, -.55));   // the trigger lever
  // a spare bolt or two on the ground
  for (let i = 0; i < 2; i++) { g.add(part(G3.cyl(.02, .02, 1.2, 6), M(0x3a2a1a), .55 + i * .08, .04, 0, Math.PI / 2, .2)); g.add(part(G3.cone(.04, .16, 4), ir, .55 + i * .08 + .12, .04, .62, Math.PI / 2, .2)); }
  if (m.ammo && m.ammo.flame) st.add(part(G3.cone(.06, .22, 6), GLOW(0xff7a20, 1.3), 0, .2, .9));
  return g;
};
Object.assign(STYLES, {
  // the Siege Veteran: a hunched old Orc in a leather apron with a heavy mallet and a wrapped head; his crew in rags with tools
  siegeVeteran: { skin: 0x6a6150, body: 0x3a2a20, tabard: 0x2a1c14, legs: 0x2a221b, boots: 0x161311, helm: 'mordor', hair: 0x0e0e0e, hunch: .4, orc: 1, straps: 1, bareArms: 1, rags: 0x3a2618, fur: 0x2a2018, furCollar: 1 },
  siegeCrew:    { skin: 0x6c6553, body: 'skin', tabard: 0x3a2a1c, legs: 0x2a241e, boots: 0x161311, helm: 'mordor', hair: 0x111111, hunch: .42, orc: 1, bareArms: 1, straps: 1, rags: 0x3a2618 }
});

/* ===================== the named Ringwraiths ===================== */
/* each one is the cowled Ringwraith of models-mordor.js, with the marks that tell him apart on the table */
const wraithBase = RIDERS.wraith;
RIDERS.wraith = (m, look, gear, seated) => {
  const g = wraithBase(m, look, gear, seated), up = g.userData.to, head = g.userData.head, st = look.style;
  const gold = M(0xb8903a, { metalness: .85, roughness: .32 }), bronze = M(0x8a5a2a, { metalness: .8, roughness: .38 }), ir = M(0x34302d, { map: steelTex(), metalness: .8, roughness: .36 });
  if (st === 'umbar') {
    // the Knight of Umbar: a crown of gold points over the cowl, gilded mantle clasps and a heavy curved blade
    head.add(part(G3.tor(.152, .018), gold, 0, .09, 0, Math.PI / 2 - .1));
    for (let i = 0; i < 9; i++) { const a = (i / 9 - .5) * Math.PI * 1.4; head.add(part(G3.cone(.022, .12 + (i % 2) * .06, 4), gold, Math.sin(a) * .15, .17 + (i % 2) * .03, Math.cos(a) * .15, Math.cos(a) * -.2, 0, Math.sin(a) * .2)); }
    for (const sx of [-1, 1]) up.add(part(G3.sph(.035, 8, 6), gold, sx * .13, .4, .13));
    up.add(part(G3.tor(.17, .012), gold, 0, .03, 0, Math.PI / 2));
    gear.gold = 1;
  } else if (st === 'betrayer') {
    // the Betrayer: twin poisoned blades that glow a sickly green, a jewelled band across the hood
    head.add(part(G3.tor(.15, .014), bronze, 0, .1, .02, Math.PI / 2 - .25));
    head.add(part(new THREE.OctahedronGeometry(.025), GLOW(0x5aff6a, .9), 0, .12, .16));
    delete gear.sword; gear.twin = 1; gear.poisonGlow = 1;
  } else if (st === 'undying') {
    // the Undying: a towering helm with long horns swept back, and a blood-red mantle
    put(head, part(G3.sph(.155, 14, 8, 0, Math.PI * 2, 0, Math.PI * .45), ir, 0, .03, -.01)).scale.set(1.04, 1.25, 1.12);
    for (const sx of [-1, 1]) head.add(tube([[sx * .12, .12, 0], [sx * .26, .22, -.08], [sx * .32, .4, -.22], [sx * .28, .55, -.36]], .035, .006, ir, 12));
    head.add(part(G3.cone(.03, .28, 5), ir, 0, .3, -.02));
    tatters(up, .29, .2, 10, C(0x5a0c0c, { side: THREE.DoubleSide }), .12, 11, Math.PI * .9, Math.PI * .55);
  } else if (st === 'shadowLord') {
    // the Shadow Lord: wrapped in a drifting cloud of darkness
    const smoke = M(0x050506, { transparent: true, opacity: .42, depthWrite: false, roughness: 1 });
    for (let i = 0; i < 11; i++) { const a = i * 2.3, h = .1 + (i % 4) * .2; put(g, part(G3.sph(.11 + (i % 3) * .05, 10, 8), smoke, Math.sin(a) * .3, h, Math.cos(a) * .28)).scale.set(1.4, .8, 1.4); }
    put(head, part(G3.sph(.2, 12, 10), smoke, 0, .05, 0)).scale.set(1.2, 1, 1.2);
    head.add(part(G3.sph(.012, 6, 5), GLOW(0xd8e4ff, 1.4), -.035, -.01, .13)); head.add(part(G3.sph(.012, 6, 5), GLOW(0xd8e4ff, 1.4), .035, -.01, .13));
  } else if (st === 'darkMarshal') {
    // the Dark Marshal: armoured like a knight under the robe, a great flanged helm and a heavy mace
    for (const sx of [-1, 1]) pauldron(up, sx, ir, true, false);
    put(head, part(G3.lathe([[.15, -.12], [.155, 0], [.145, .1], [.11, .18], [.05, .22], [0, .23]], 12), ir, 0, .02, 0)).scale.z = 1.1;
    head.add(part(G3.box(.17, .014, .02), VOID(), 0, .03, .16));
    head.add(part(G3.box(.018, .2, .03), ir, 0, .08, .16));
    for (let i = -2; i <= 2; i++) head.add(part(G3.box(.012, .06, .18), ir, i * .045, .25, -.02));
    up.add(part(G3.box(.24, .3, .04), ir, 0, .2, .145, -.1));
    delete gear.sword; gear.club = 1; gear.maceHead = 1;
  } else if (st === 'dwimmerlaik') {
    // the Dwimmerlaik: a tall peaked cowl bound in chains, a long two-handed blade
    head.add(part(G3.cone(.12, .38, 8), C(0x0c0c0f, { side: THREE.DoubleSide }), 0, .28, -.06, -.35));
    for (let i = 0; i < 3; i++) head.add(part(G3.tor(.14 - i * .012, .012), RUST(), 0, -.06 + i * .07, 0, Math.PI / 2 - .2 + i * .1));
    for (let i = 0; i < 5; i++) up.add(part(G3.tor(.026, .008), RUST(), .19 - i * .07, .34 - i * .06, .13, 0, i, 0));
    delete gear.sword; gear.twoH = 1;
  } else if (st === 'tainted') {
    // the Tainted: rotting robes stained green, drips of decay and a pale green glow from inside the hood
    const rot = M(0x2e3a1c, { roughness: .95, side: THREE.DoubleSide });
    tatters(up, .29, .1, 12, rot, .18, 13); tatters(g, .27, .2, 10, rot, .2, 17);
    const ooze = GLOW(0x7fbf3a, .6);
    for (let i = 0; i < 8; i++) { const a = i * 2.1; g.add(part(G3.sph(.025, 6, 5), ooze, Math.sin(a) * .24, .2 + (i % 3) * .2, Math.cos(a) * .2)); }
    head.add(part(G3.sph(.09, 10, 8), M(0x3c6a1a, { emissive: 0x4a8a1a, emissiveIntensity: .8, transparent: true, opacity: .7 }), 0, -.02, .03));
    for (let i = 0; i < 6; i++) g.add(part(G3.sph(.008, 4, 3), VOID(), Math.sin(i * 1.7) * .35, .9 + (i % 3) * .12, Math.cos(i * 1.3) * .3));   // flies
  } else if (st === 'khamul') {
    // Khamûl the Easterling: bronze scale armour on the shoulders, a bronze-banded crown and a curved Easterling blade
    for (const sx of [-1, 1]) { pauldron(up, sx, bronze, true, false); for (let r = 0; r < 3; r++) up.add(part(G3.box(.1, .015, .06), M(0xc98a3a, { metalness: .85, roughness: .3 }), sx * (.2 + r * .02), .36 - r * .05, .03, 0, 0, -sx * .5)); }
    head.add(part(G3.tor(.15, .02), bronze, 0, .08, 0, Math.PI / 2 - .1));
    for (let i = 0; i < 5; i++) { const a = (i / 4 - .5) * 1.6; head.add(part(G3.cone(.03, .14, 4), M(0xc98a3a, { metalness: .85, roughness: .3 }), Math.sin(a) * .15, .16, Math.cos(a) * .15, 0, 0, Math.sin(a) * .2)); }
    up.add(part(G3.box(.26, .2, .03), bronze, 0, .22, .14, -.1));
    gear.gold = 1;
  }
  return g;
};
/* weapons for them */
ARMS.poisonGlow = hand => { for (let i = 0; i < 4; i++) hand.add(part(G3.sph(.014, 6, 5), GLOW(0x5aff6a, 1.2), .0, .25 + i * .1, .05)); };
ARMS.maceHead = hand => { const h = new THREE.Group(); h.position.set(0, .48, .08); h.rotation.x = .5; hand.add(h); h.add(part(G3.sph(.07, 10, 8), BLACKIRON(), 0, 0, 0)); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; h.add(part(G3.box(.02, .1, .06), BLACKIRON(), Math.sin(a) * .06, 0, Math.cos(a) * .06, 0, a, 0)); } };

/* ===================== helms and shields ===================== */
HELMS.gothmog = (head, st) => {
  // Gothmog: no helm over his swollen, misshapen head; one side of his face bulges and droops, a scrap of red cloth
  const sk = M(st.skin, { roughness: .6 });
  put(head, part(G3.sph(.12, 12, 10), sk, .06, .06, -.02)).scale.set(1, 1.1, 1.05);
  put(head, part(G3.sph(.07, 10, 8), sk, .09, -.02, .08)).scale.set(1, .8, .7);
  head.add(part(G3.sph(.02, 6, 5), M(0xd8c89a, { roughness: .4 }), .085, -.01, .135));
  for (let i = 0; i < 5; i++) head.add(part(G3.sph(.018, 5, 4), M(0x7a6a58), -.08 + i * .03, .14, .02 - i * .01));
  head.add(part(G3.box(.06, .015, .02), M(0x2a1410), -.02, -.07, .12));
};
HELMS.blackGuard = HELMS.blackGuardCrest = (head, st) => {
  // the Black Guard of Barad-dûr: a tall black helm with a wide brim of spikes and a narrow T-slit face
  const ir = M(0x1c1a19, { map: steelTex(), metalness: .78, roughness: .36 }), big = st.helm === 'blackGuardCrest';
  put(head, part(G3.lathe([[.14, -.11], [.145, -.02], [.14, .08], [.12, .16], [.08, .23], [.03, .3], [0, .34]], 12), ir, 0, .03, 0)).scale.z = 1.08;
  head.add(part(G3.box(.15, .016, .02), VOID(), 0, .03, .15)); head.add(part(G3.box(.02, .1, .02), VOID(), 0, -.02, .152));
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; head.add(part(G3.cone(.016, .11, 4), ir, Math.sin(a) * .15, .1, Math.cos(a) * .16, Math.cos(a) * .9, 0, -Math.sin(a) * .9)); }
  head.add(part(G3.cone(.02, big ? .3 : .16, 5), ir, 0, .42 + (big ? .07 : 0), 0));
  if (big) for (const s of [-1, 1]) head.add(part(G3.cone(.018, .2, 4), ir, s * .1, .32, -.03, 0, 0, -s * .5));
};
HELMS.mordorUruk = HELMS.mordorUrukCrest = (head, st) => {
  // a Mordor Uruk-hai helm: a rounded iron skull-cap with a pointed brow, cheek guards and a ridge of spikes
  const ir = BLACKIRON(), big = st.helm === 'mordorUrukCrest';
  put(head, part(G3.sph(.142, 12, 9, 0, Math.PI * 2, 0, Math.PI * .55), ir, 0, .02, 0)).scale.set(1, 1, 1.1);
  head.add(part(G3.cone(.04, .14, 4), ir, 0, .07, .14, Math.PI / 2 + .6));
  for (const s of [-1, 1]) head.add(part(G3.box(.02, .14, .1), ir, s * .13, -.03, .05, 0, -s * .25, 0));
  for (let i = 0; i < 4; i++) head.add(part(G3.cone(.018, .1 + (big ? .06 : 0), 4), ir, 0, .17 - i * .015, .06 - i * .06, -.4));
  if (big) head.add(part(G3.box(.03, .1, .26), C(0x5a120c), 0, .19, -.08, -.3));
};
HELMS.blackNumenor = HELMS.blackNumenorCrest = (head, st) => {
  // the Black Númenóreans: a tall black war-helm with a full face mask cut with narrow eyes, and a raised crest
  const ir = M(0x15141a, { map: steelTex(), metalness: .82, roughness: .3 }), big = st.helm === 'blackNumenorCrest';
  put(head, part(G3.lathe([[.128, -.1], [.132, 0], [.125, .1], [.1, .17], [.06, .22], [0, .25]], 12), ir, 0, .03, 0)).scale.z = 1.08;
  head.add(part(G3.box(.16, .2, .03), ir, 0, -.01, .12, -.05));
  for (const s of [-1, 1]) head.add(part(G3.box(.045, .012, .02), VOID(), s * .035, .05, .136, -.05, 0, s * .15));
  head.add(part(G3.box(.02, .22, .3), ir, 0, .26, -.03));
  if (big) { head.add(part(G3.box(.022, .14, .22), C(0x6a0c0c), 0, .36, -.06)); for (const s of [-1, 1]) head.add(tube([[s * .12, .1, -.02], [s * .2, .2, -.12], [s * .22, .32, -.24]], .018, .004, ir, 8)); }
};
HELMS.shagrat = (head, st) => {
  // Shagrat: bare-headed, scarred and broad, with a heavy iron collar
  head.add(part(G3.tor(.11, .03), RUST(), 0, -.13, 0, Math.PI / 2));
  for (let i = 0; i < 3; i++) head.add(part(G3.box(.012, .08, .012), M(0x9a5a4a), -.05 + i * .04, .06, .12, 0, 0, .5));
};
SHIELDS.blackGuard = sh => {
  // a tall black kite shield with a spiked iron boss and a lidless Eye in red
  const tex = ctex('shield-blackguard', 200, 320, (x, w, h) => { x.fillStyle = '#0e0d0d'; x.fillRect(0, 0, w, h); x.strokeStyle = '#4a1410'; x.lineWidth = 8; x.strokeRect(10, 10, w - 20, h - 20); eyeOf(x, w / 2, h * .42, w * .38, h * .1); grime(x, w, h, 50, .2); });
  const k = new THREE.Shape(), w = .38, H = .62; k.moveTo(-w / 2, H / 2); k.lineTo(w / 2, H / 2); k.lineTo(w / 2, -H * .1); k.lineTo(0, -H / 2); k.lineTo(-w / 2, -H * .1); k.closePath();
  const back = part(slab(k, .02, .004), BLACKIRON(), 0, 0, -.004); back.scale.set(1.06, 1.04, 1); sh.add(back);
  sh.add(part(slab(k, .026, .002), TEXM(tex, { roughness: .7, metalness: .2 }), 0, 0, .006));
  sh.add(part(G3.cone(.04, .12, 6), BLACKIRON(), 0, .02, .07, Math.PI / 2));
  for (let i = 0; i < 4; i++) sh.add(part(G3.cone(.014, .08, 4), BLACKIRON(), -w / 2 + .05 + i * (w - .1) / 3, H / 2 + .03, .01));
};
SHIELDS.blackNumenor = sh => {
  // a long black shield edged in dull red, with a pale crowned emblem
  const tex = ctex('shield-bn', 200, 320, (x, w, h) => { x.fillStyle = '#121016'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5a1010'; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#8a8478'; x.beginPath(); x.moveTo(w / 2, h * .25); x.lineTo(w * .62, h * .55); x.lineTo(w / 2, h * .7); x.lineTo(w * .38, h * .55); x.closePath(); x.fill(); for (let i = 0; i < 3; i++) x.fillRect(w * .4 + i * w * .08, h * .18, w * .04, h * .07); grime(x, w, h, 40, .18); });
  const k = new THREE.Shape(), w = .34, H = .66; k.moveTo(-w / 2, H / 2); k.quadraticCurveTo(0, H / 2 + .05, w / 2, H / 2); k.lineTo(w / 2, -H * .2); k.quadraticCurveTo(w / 4, -H * .4, 0, -H / 2); k.quadraticCurveTo(-w / 4, -H * .4, -w / 2, -H * .2); k.closePath();
  sh.add(part(slab(k, .026, .003), TEXM(tex, { roughness: .6, metalness: .25 }), 0, 0, 0));
};
SHIELDS.razgush = sh => {
  // Razgûsh: a heavy round shield of iron bands and bone, a broken Elven helm nailed to its face
  sh.add(part(G3.cyl(.27, .26, .04, 12), M(0x2a2420, { map: leatherTex(), roughness: .85 }), 0, 0, 0, Math.PI / 2));
  for (let i = 0; i < 3; i++) sh.add(part(G3.box(.52, .03, .03), RUST(), 0, -.15 + i * .15, .025));
  sh.add(part(G3.sph(.09, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xb8975c, { metalness: .8, roughness: .35 }), 0, 0, .03, Math.PI / 2));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; sh.add(part(G3.cone(.02, .1, 4), M(0xd5c9ab), Math.cos(a) * .27, Math.sin(a) * .27, .01, 0, 0, a - Math.PI / 2)); }
};
SHIELDS.shagrat = sh => {
  // Shagrat's shield: a crude curved iron plate, dented and rusted, with the Red Eye daubed on it
  const tex = ctex('shield-shagrat', 128, 192, (x, w, h) => { x.fillStyle = '#3a2a22'; x.fillRect(0, 0, w, h); eyeOf(x, w / 2, h * .45, w * .34, h * .1); grime(x, w, h, 60, .3); });
  sh.add(part(G3.cyl(.3, .3, .5, 12, true, -Math.PI * .28, Math.PI * .56), TEXM(tex, { side: THREE.DoubleSide, metalness: .4, roughness: .6 }), 0, 0, -.24));
};

/* ===================== Orc, Uruk-hai and Mannish styles ===================== */
Object.assign(STYLES, {
  gothmog:        { skin: 0x6a6456, body: 'dark', tabard: 0x2a1c16, legs: 0x241e19, boots: 0x161311, helm: 'gothmog', hair: 0x111111, hunch: .48, orc: 1, pauldron: 1, plates: 1, ironArms: 1, cape: 0x3a120e, lining: 0x1a0c0a, rags: 0x2a1c16, mail: 1 },
  enforcer:       { skin: 0x5e5848, body: 'dark', tabard: 0x1a1414, legs: 0x1b1919, boots: 0x0e0d0c, helm: 'morannonCrest', hair: 0x0c0c0c, hunch: .18, orc: 1, plates: 1, pauldron: 1, ironArms: 1, mail: 1, strips: 1 },
  shagrat:        { skin: 0x4a3a2c, body: 'dark', tabard: 0x2a1c14, legs: 0x1e1915, boots: 0x120f0d, helm: 'shagrat', hair: 0x0d0b0a, hunch: .14, orc: 1, pauldron: 1, plates: 1, ironArms: 1, mail: 1, strips: 1, rags: 0x3a2214 },
  gorbag:         { skin: 0x7a7258, body: 'dark', tabard: 0x2a2e26, legs: 0x242019, boots: 0x161311, helm: 'mordorCrest', hair: 0x1a1a14, hunch: .32, orc: 1, mail: 1, straps: 1, longHair: 1, rags: 0x2a3222, spad: 1 },
  zagdush:        { skin: 0x6c6553, body: 'skin', tabard: 0x3a1a12, legs: 0x2a221b, boots: 0x161311, helm: 'none', hair: 0x0e0e0e, hunch: .3, orc: 1, bareArms: 1, straps: 1, longHair: 1, wild: 1, rags: 0x4a1a12, ironArms: 1 },
  goroth:         { skin: 0x625a4a, body: 'dark', tabard: 0x2a1410, legs: 0x241e19, boots: 0x161311, helm: 'morannon', hair: 0x0e0e0e, hunch: .24, orc: 1, plates: 1, pauldron: 1, ironArms: 1, mail: 1, cape: 0x2a100c, lining: 0x4a1610 },
  muzgur:         { skin: 0x6e6852, body: 'dark', tabard: 0x1e1a14, legs: 0x251f19, boots: 0x161311, helm: 'none', hair: 0x0e0e0e, hunch: .5, orc: 1, rags: 0x2e2a1e, bones: 1, fur: 0x1f1a15, furCollar: 1, longHair: 1, cape: 0x14120e, lining: 0x2a2a1a },
  razgush:        { skin: 0x5a5444, body: 'dark', tabard: 0x2a221a, legs: 0x241e19, boots: 0x161311, helm: 'mordorCrest', hair: 0x0e0e0e, hunch: .26, orc: 1, plates: 1, pauldron: 1, ironArms: 1, mail: 1, fur: 0x3a2e22, furCollar: 1, bones: 1 },
  guritz:         { skin: 0x6c6553, body: 'dark', tabard: 0x3a1610, legs: 0x2a241e, boots: 0x161311, helm: 'mordorCrest', hair: 0x111111, hunch: .26, orc: 1, plates: 1, pauldron: 1, ironArms: 1, cape: 0x3a100c, lining: 0x1a0a08 },
  blackGuard:     { skin: 0x2e2420, body: 'dark', tabard: 0x0e0c0c, legs: 0x141212, boots: 0x0a0909, helm: 'blackGuard', hair: 0x0a0a0a, hunch: .08, orc: 1, plates: 1, pauldron: 1, ironArms: 1, mail: 1, strips: 1 },
  blackGuardCaptain: { skin: 0x2e2420, body: 'dark', tabard: 0x0e0c0c, legs: 0x141212, boots: 0x0a0909, helm: 'blackGuardCrest', hair: 0x0a0a0a, hunch: .06, orc: 1, plates: 1, pauldron: 1, ironArms: 1, mail: 1, strips: 1, cape: 0x0c0a0a, lining: 0x5a0c0c },
  mordorUruk:     { skin: 0x34261e, body: 'dark', tabard: 0x1a1412, legs: 0x1e1915, boots: 0x120f0d, helm: 'mordorUruk', hair: 0x0d0b0a, hunch: .12, orc: 1, plates: 1, ironArms: 1, spad: 1, strips: 1, bareArms: 1, straps: 1 },
  mordorUrukCaptain: { skin: 0x34261e, body: 'dark', tabard: 0x1a1412, legs: 0x1e1915, boots: 0x120f0d, helm: 'mordorUrukCrest', hair: 0x0d0b0a, hunch: .1, orc: 1, plates: 1, pauldron: 1, ironArms: 1, strips: 1, cape: 0x1a1210, lining: 0x5a120c },
  blackNumenorean: { skin: 0xb59a86, body: 'dark', tabard: 0x101014, legs: 0x141218, boots: 0x0c0b0c, helm: 'blackNumenor', hair: 0x0a0a0a, plates: 1, mail: 1, ironArms: 1, cape: 0x0c0b10, lining: 0x3a0c0c, gilt: 1 },
  blackNumenoreanCaptain: { skin: 0xb59a86, body: 'dark', tabard: 0x101014, legs: 0x141218, boots: 0x0c0b0c, helm: 'blackNumenorCrest', hair: 0x0a0a0a, plates: 1, mail: 1, pauldron: 1, ironArms: 1, cape: 0x0c0b10, lining: 0x6a0c0c, gilt: 1 }
});

/* ===================== Shelob ===================== */
FIGS.shelob = m => {
  // Her Ladyship: a vast black spider, a swollen abdomen streaked with pale grey, a ring of glittering eyes, long hooked legs and dripping fangs
  const g = new THREE.Group(), body = M(0x14120f, { roughness: .55 }), hairy = M(0x221d18, { map: leatherTex(), roughness: .9 }), pale = M(0x6a665c, { roughness: .7 }), fang = M(0xb8ad94, { roughness: .4 });
  const tex = ctex('shelob-back', 256, 256, (x, w, h) => { x.fillStyle = '#16130f'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(150,140,120,.55)'; x.lineWidth = 6; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(w / 2, 20 + i * 30); x.quadraticCurveTo(w * .2, 40 + i * 30, 10, 60 + i * 30); x.moveTo(w / 2, 20 + i * 30); x.quadraticCurveTo(w * .8, 40 + i * 30, w - 10, 60 + i * 30); x.stroke(); } grime(x, w, h, 60, .25); });
  const abd = part(G3.sph(.75, 18, 14), TEXM(tex, { roughness: .5 }), 0, 1.15, -.85); abd.scale.set(1.05, .85, 1.25); abd.rotation.x = -.35; g.add(abd);
  g.add(part(G3.sph(.18, 10, 8), body, 0, .85, -1.75));   // spinnerets
  const ceph = part(G3.sph(.42, 14, 12), body, 0, .95, .25); ceph.scale.set(1, .7, 1.25); g.add(ceph);
  g.add(part(G3.cyl(.16, .22, .3, 10), hairy, 0, .98, -.2, Math.PI / 2));
  // the eyes: two great ones and a cluster of smaller ones, glinting
  const eye = GLOW(0x9adfff, .7);
  for (const s of [-1, 1]) { g.add(part(G3.sph(.075, 10, 8), eye, s * .12, 1.15, .66)); g.add(part(G3.sph(.04, 8, 6), eye, s * .22, 1.17, .55)); g.add(part(G3.sph(.03, 8, 6), eye, s * .06, 1.24, .6)); g.add(part(G3.sph(.025, 6, 5), eye, s * .28, 1.1, .48)); }
  // fangs and palps
  for (const s of [-1, 1]) { g.add(tube([[s * .1, .86, .72], [s * .13, .66, .86], [s * .07, .5, .82]], .045, .008, fang, 10)); g.add(part(G3.sph(.02, 6, 5), GLOW(0x8aff6a, .6), s * .07, .48, .82)); g.add(tube([[s * .2, .9, .7], [s * .32, .78, .98], [s * .26, .52, 1.12]], .04, .025, hairy, 10)); }
  // eight long legs: up to a high knee, then down to the ground, splayed wide
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const a = (.85 - i * .55), hip = [s * .3, .95, .45 - i * .18], knee = [s * (1.0 + i * .05), 1.75 - i * .1, .45 - i * .18 + Math.cos(a) * .55], tip = [s * (1.55 + (i === 1 || i === 2 ? .15 : 0)), .05, .45 - i * .18 + Math.cos(a) * 1.25];
    g.add(limb(hip, knee, .07, hairy, .055)); g.add(limb(knee, lerp3(knee, tip, .55), .055, body, .04)); g.add(limb(lerp3(knee, tip, .55), tip, .04, body, .012));
    g.add(part(G3.sph(.065, 8, 6), pale, ...knee));
  }
  // scraps of web and bones on the base
  const web = M(0xe8e4d8, { transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false });
  for (let i = 0; i < 5; i++) g.add(part(G3.box(.02, .5, .002), web, Math.sin(i * 1.9) * .9, .3, Math.cos(i * 1.9) * .9 - .4, 0, i, .6));
  for (let i = 0; i < 3; i++) put(g, part(G3.sph(.08, 8, 6), M(0xd8cfb8, { roughness: .6 }), -.8 + i * .7, .05, 1.0 - i * .3)).scale.set(.9, .8, 1.1);
  return g;
};
/* The Spiders of Mirkwood, the Wild Warg Chieftain and the Wargs without a rider, drawn while their sculpted files load: Shelob's body and the Warg of the riders at another size */
FIGS.mirkwoodSpider = m => { const g = FIGS.shelob(m); g.scale.setScalar(UNITS[m.uid].base / UNITS.shelob.base); return g; };
FIGS.wildWarg = () => { const g = warg(); g.scale.setScalar(1.2); return g; };
FIGS.loneWarg = () => warg();
}
