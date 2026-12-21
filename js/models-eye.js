/* War Table – figures for the Army of the Great Eye: the Great Beast of Gorgoroth, siege engines and their crews,
   the named Ringwraiths, Gothmog, Shelob, the Black Guard of Barad-dûr, Mordor Uruk-hai and the Black Númenóreans.
   Loaded after models-mordor.js; uses its helpers (C, HIDE, IRON, BLACKIRON, RUST, GLOW, VOID, tube, tatters, eyeOf). */
{
const { C, HIDE, IRON, BLACKIRON, RUST, GLOW, VOID, tube, tri, tatters, eyeOf, ringwraith, GHOST } = window.MORDOR3D;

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
}
