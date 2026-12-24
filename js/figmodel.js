/* Sculpted figure models (GLB files in models/). Only the units in FILES use them, and only the models that carry a
   bow, a spear or a sword. A battle loads the far files of the units it contains, after it has started, so a battle
   without Elves downloads nothing and no battle waits for a download: until a file has loaded, the code-built figure
   from models.js is used. The close-up files load only when a figure first comes near the camera. Every copy of a
   unit shares the geometry and textures of one loaded file. */
(function () {
  // one kind of model per weapon: an archer with a bow, a spearman with a spear, a swordsman otherwise
  // the armoured Elf warriors of the lists that have them (the lightly dressed Lothlorien Warrior and the
  // Wood Elf Sentinel keep their code-built figures). The same files serve every unit listed here.
  const SETS = {
    archer: { far: 'models/archer_far_512.glb', close: 'models/archer_close_1k.glb' },
    sword:  { far: 'models/sword_far_512.glb',  close: 'models/sword_1k.glb',       },
    spear:  { far: 'models/spear_far_512.glb',  close: 'models/spear_1k.glb',       }
  };
  // the High Elves' cloth is blue: their own files, recoloured offline (the green cloth turned blue, the rest unchanged)
  const BLUE_SETS = {
    archer: { far: 'models/archer_far_blue.glb', close: 'models/archer_far_blue.glb' },
    sword:  { far: 'models/sword_far_blue.glb',  close: 'models/sword_far_blue.glb',  },
    spear:  { far: 'models/spear_far_blue.glb',  close: 'models/spear_far_blue.glb',  }
  };
  // THE TABLE: unit key -> its sculpted files by kind ('archer', 'spear', 'sword'; 'hero' for a named hero on foot,
  // 'mounted' for the same hero on his horse). To add a model: add its GLB files to models/, then one entry here.
  // A kind without files leaves that figure code-built. The base disc is measured from each file, so no size is typed in.
  const FILES = {
    // Men of the West: TTS-derived sculpts in models/motw/ (sources in models/motw/SOURCES.md)
    aragorn: { hero: { far: 'models/motw/aragorn.glb', close: 'models/motw/aragorn.glb' } , mounted: { far: 'models/motw/aragorn_ahorse.glb', close: 'models/motw/aragorn_ahorse.glb' } },
    cap_mt: { hero: { far: 'models/motw/cap_mt.glb', close: 'models/motw/cap_mt.glb' } },
    cap_rohan: { hero: { far: 'models/motw/cap_rohan.glb', close: 'models/motw/cap_rohan.glb' } },
    imrahil: { hero: { far: 'models/motw/imrahil.glb', close: 'models/motw/imrahil.glb' } },
    beregond: { hero: { far: 'models/motw/beregond.glb', close: 'models/motw/beregond.glb' } },
    cap_da: { hero: { far: 'models/motw/cap_da.glb', close: 'models/motw/cap_da.glb' } },
    gandalf_white: { hero: { far: 'models/motw/gandalf.glb', close: 'models/motw/gandalf.glb' } , mounted: { far: 'models/motw/gandalf_sfax.glb', close: 'models/motw/gandalf_sfax.glb' } },
    gimli: { hero: { far: 'models/motw/gimli.glb', close: 'models/motw/gimli.glb' } },
    gwaihir: { hero: { far: 'models/motw/gwaihir.glb', close: 'models/motw/gwaihir.glb' } },
    merry: { hero: { far: 'models/motw/merry.glb', close: 'models/motw/merry.glb' } },
    pippin: { hero: { far: 'models/motw/pippin.glb', close: 'models/motw/pippin.glb' } },
    eomer: { hero: { far: 'models/motw/eomer.glb', close: 'models/motw/eomer.glb' }, mounted: { far: 'models/motw/eomer.glb', close: 'models/motw/eomer.glb' } },
    great_eagle: { hero: { far: 'models/motw/eagle.glb', close: 'models/motw/eagle.glb' }, sword: { far: 'models/motw/eagle.glb', close: 'models/motw/eagle.glb' } },
    knight_da: { sword: { far: 'models/motw/knight_da.glb', close: 'models/motw/knight_da.glb' }, spear: { far: 'models/motw/knight_da.glb', close: 'models/motw/knight_da.glb' }, archer: { far: 'models/motw/knight_da.glb', close: 'models/motw/knight_da.glb' } , mounted: { far: 'models/motw/knight_lance.glb', close: 'models/motw/knight_lance.glb' } },
    maa_da: { sword: { far: 'models/motw/maa_da.glb', close: 'models/motw/maa_da.glb' }, spear: { far: 'models/motw/maa_da.glb', close: 'models/motw/maa_da.glb' }, archer: { far: 'models/motw/maa_da.glb', close: 'models/motw/maa_da.glb' } },
    // Warrior of Minas Tirith: the option models from the index (MESBG_Cleaned), each with the same sculpt texture
    w_mt: { sword: { far: 'models/motw/w_sh.glb', close: 'models/motw/w_sh.glb' }, spear: { far: 'models/motw/w_shsp.glb', close: 'models/motw/w_shsp.glb' }, archer: { far: 'models/motw/w_bow.glb', close: 'models/motw/w_bow.glb' }, banner: { far: 'models/motw/w_banner.glb', close: 'models/motw/w_banner.glb' } },
    w_rohan: { sword: { far: 'models/motw/w_rohan.glb', close: 'models/motw/w_rohan.glb' }, spear: { far: 'models/motw/w_rohan.glb', close: 'models/motw/w_rohan.glb' }, archer: { far: 'models/motw/w_rohan.glb', close: 'models/motw/w_rohan.glb' } },
    // the Galadhrim Warrior with a banner: Markus's own model, which carries its own banner (no banner is added in code)
    gal_w: Object.assign({}, SETS, { banner: { far: 'models/gal_banner_far_512.glb', close: 'models/gal_banner_close_1k.glb' } }), riv_w: BLUE_SETS,
    // the Galadhrim Court Guard: Markus's own model (spear kind, as his gear); it no longer borrows the Galadhrim spear
    guard_gc: { spear: { far: 'models/guard_gc_far_512.glb', close: 'models/guard_gc_close_1k.glb' } },
    // the Lothlorien Warrior: its bow, its Wood Elf spear, or else its sword (throwing weapons too)
    // the Lothlorien Warrior: its bow (archer) or its Wood Elf spear (spear); a bow is shown first, as on every Elf
    lor_w: { archer: { far: 'models/lor_archer_far_512.glb', close: 'models/lor_archer_close_1k.glb' },
             spear: { far: 'models/lor_spear_far_512.glb', close: 'models/lor_spear_close_1k.glb' },
             sword: { far: 'models/lor_sword_far_512.glb', close: 'models/lor_sword_close_1k.glb' } },
    // the Wood Elf Sentinel: its own bow model (the Sentinel always carries a bow)
    sentinel: { archer: { far: 'models/sentinel_far_512.glb', close: 'models/sentinel_close_1k.glb' } },
    // Galadriel, Lady of Light: her own model on foot, as a Hero (her crown and gear as on every Hero)
    galadriel: { hero: { far: 'models/galadriel_far_512.glb', close: 'models/galadriel_close_1k.glb' },
                 mirror: { far: 'models/mirror_far_512.glb', close: 'models/mirror_far_512.glb' } },
    // Celeborn, Lord of Galadhrim: his own model on foot, as a Hero
    celeborn: { hero: { far: 'models/celeborn_far_512.glb', close: 'models/celeborn_close_1k.glb' } },
    // Haldir: his model with the bow is used with or without the Elf bow; the bow icon shows only when he takes it
    haldir: { hero: { far: 'models/haldir_far_512.glb', close: 'models/haldir_close_1k.glb' } },
    // Rúmil, Warden of Caras Galadhon: his own model on foot, as a Hero
    rumil: { hero: { far: 'models/rumil_far_512.glb', close: 'models/rumil_close_1k.glb' } },
    // Orophin, Elf of Lothlorien: his own model on foot, as a Hero
    lor_cap: { hero: { far: 'models/lor_cap_far_512.glb', close: 'models/lor_cap_close_1k.glb' } },
    gal_cap: { hero: { far: 'models/gal_cap_far_512.glb', close: 'models/gal_cap_close_1k.glb' } },
    orophin: { hero: { far: 'models/orophin_far_512.glb', close: 'models/orophin_close_1k.glb' } },
    gal_knight: { mounted: { far: 'models/gal_knight_far_512.glb', close: 'models/gal_knight_close_1k.glb' }, mountedSh: { far: 'models/gal_knight_sh_far_512.glb', close: 'models/gal_knight_sh_close_1k.glb' } },
    // Glorfindel on foot; he also stands in while mounted until his own mounted model exists
    glorfindel: {
      hero: { far: 'models/glorfindel_far_512.glb', close: 'models/glorfindel_close_2k.glb' },
      mounted: { far: 'models/glorfindel_mounted_far_512.glb', close: 'models/glorfindel_mounted_close_2k.glb' }
    },
    elrond: {
      hero: { far: 'models/elrond_far_512.glb', close: 'models/elrond_close_1k.glb' },
      mounted: { far: 'models/elrond_mounted_far_512.glb', close: 'models/elrond_mounted_close_1k.glb' }
    }
  };
  // a Galadhrim Knight on foot (his horse slain, or thrown) looks like the Galadhrim Warrior with the same gear
  FILES.gal_knight = Object.assign({}, FILES.gal_w, FILES.gal_knight);
  // gear that the sculpted figures do not show (a banner, horn or drum): those figures stay code-built
  const NOT_SHOWN = ['banner', 'horn', 'drum'];
  const bannedKnight = m => m.uid === 'gal_knight' && kindOf(m).indexOf('mounted') === 0;   // his sculpt has no banner: one is added
  const NEAR = 6;                  // distance (game units) at which the close-up version takes over
  const cache = {};                // cache[uid][kind] = { far, base, close, closeBase, url }
  const byUrl = {};                // one download per file
  const live = new Set();          // figure groups made from a sculpted model
  const tmpV = new THREE.Vector3();
  // the base disc of a loaded file: its centre and its width, from the lowest slice of the mesh (the cloak and
  // horse above it are ignored). Returned in the file's own units.
  function measure(scene) {
    scene.updateMatrixWorld(true);
    let minY = Infinity, maxY = -Infinity; const pts = [];
    const v = new THREE.Vector3();
    scene.traverse(o => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        pts.push(v.x, v.y, v.z);
        if (v.y < minY) minY = v.y; if (v.y > maxY) maxY = v.y;
      }
    });
    const thr = minY + .02 * (maxY - minY);
    // the centre of the base's outline, then the round disc that holds all of it: a 40 mm horse base is drawn
    // as a round 40 mm disc even when the sculpt's base is oval
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < pts.length; i += 3) {
      if (pts[i + 1] > thr) continue;
      if (pts[i] < x0) x0 = pts[i]; if (pts[i] > x1) x1 = pts[i];
      if (pts[i + 2] < z0) z0 = pts[i + 2]; if (pts[i + 2] > z1) z1 = pts[i + 2];
    }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    let rad = 0;
    for (let i = 0; i < pts.length; i += 3) {
      if (pts[i + 1] > thr) continue;
      rad = Math.max(rad, Math.hypot(pts[i] - cx, pts[i + 2] - cz));
    }
    return { minY, cx, cz, diam: 2 * rad };
  }
  function gltf(url) {
    return byUrl[url] || (byUrl[url] = new Promise(res => new THREE.GLTFLoader().load(url, gl => res(gl.scene), undefined, () => res(null))));
  }
  // which sculpted model a figure takes, from its gear (bow first, then spear, else sword)
  function kindOf(m) {
    if (m.mount && m.mount.alive && FILES[m.uid] && FILES[m.uid].mounted) return m.gear && m.gear.missile ? 'mounted' : (FILES[m.uid].mountedSh ? 'mountedSh' : 'mounted');
    if (m.gear && m.gear.banner && FILES[m.uid] && FILES[m.uid].banner) return 'banner';
    if (FILES[m.uid] && FILES[m.uid].hero) return 'hero';
    const mt = m.gear && m.gear.missile && typeof MISSILES !== 'undefined' ? MISSILES[m.gear.missile] : null;
    if (mt && mt.bow) return 'archer';
    if (m.gear && (m.gear.spear || m.gear.woodSpear)) return 'spear';
    return 'sword';
  }
  // how far the sculpted figure sinks into the table: its shared base then rests on the grass, not above it
  const SINK = 0;
  const FigModel = {
    ready(uid) { return !!cache[uid]; },
    // a figure is drawn sculpted only if its kind of model is loaded and it stands on its own base
    applies(m) {
      if (m.on != null || !cache[m.uid] || !cache[m.uid][kindOf(m)]) return false;
      // the banner bearer's model carries its own banner; every other banner figure stays code-built
      // a Galadhrim Knight with a banner, mounted, takes the sword and shield model; the banner is added on its pole
      return !(m.gear && NOT_SHOWN.some(k => m.gear[k] && !(k === 'banner' && (kindOf(m) === 'banner' || bannedKnight(m)))));
    },
    // resolves when the files asked for so far have loaded (or failed)
    loaded: Promise.resolve(),
    // loads the far files of the units in a battle (uids: the unit keys of its figures)
    load(uids) {
      // files cannot be fetched from file:// pages, so the code-built figures are used there (no error is logged)
      if (location.protocol === 'file:' || !window.THREE || !THREE.GLTFLoader) return Promise.resolve();
      const list = [];
      for (const uid of [...new Set(uids)]) {
        if (!FILES[uid]) continue;
        for (const [kind, k] of Object.entries(FILES[uid])) if (!(cache[uid] && cache[uid][kind])) list.push([uid, kind, k]);
      }
      const all = Promise.all(list.map(([uid, kind, k]) => gltf(k.far).then(far => {
        if (far) { cache[uid] = cache[uid] || {}; cache[uid][kind] = { far, base: measure(far), close: null, closeBase: null, closing: false, url: k }; }
      })));
      FigModel.loaded = all;
      return all;
    },
    // true while a unit's files are not all in (the army builder asks before it draws a portrait)
    pending(uid) {
      if (!FILES[uid] || location.protocol === 'file:') return false;
      return Object.keys(FILES[uid]).some(kind => !(cache[uid] && cache[uid][kind]));
    },
    // true when a figure is drawn differently now than when it was built (a mount was lost, or a file has arrived)
    stale(m, g) {
      const want = FigModel.applies(m) ? m.uid + '|' + kindOf(m) : null;
      const have = g && g.userData.lod ? g.userData.key : null;
      return want !== have;
    },
    // loads the close-up file of one kind once; figures already on the table get it when it arrives
    upgradeClose(uid, kind) {
      const c = cache[uid] && cache[uid][kind];
      if (!c || c.close || c.closing) return;
      c.closing = true;
      gltf(c.url.close).then(scene => {
        if (!scene) return;
        c.close = scene; c.closeBase = measure(scene);
        for (const g of live) {
          const ud = g.userData;
          if (ud.key !== uid + '|' + kind || ud.upgraded || !g.parent) continue;
          ud.upgraded = true;
          const old = ud.lod.close, nc = scene.clone(true);
          const sc = 2 * ud.r / c.closeBase.diam; nc.scale.setScalar(sc); nc.position.set(-c.closeBase.cx * sc, -c.closeBase.minY * sc, -c.closeBase.cz * sc); nc.visible = old.visible;
          ud.holder.remove(old); ud.holder.add(nc); ud.lod.close = nc;
        }
      });
    },
    // a table object from its loaded file (the Mirror of Galadriel), centred on its base disc at the rule size; null until loaded
    prop(uid, kind, r) {
      const c = cache[uid] && cache[uid][kind];
      if (!c || !c.far) return null;
      const s = 2 * r / c.base.diam, g = new THREE.Group(), m = c.far.clone(true);
      m.scale.setScalar(s); m.position.set(-c.base.cx * s, -c.base.minY * s, -c.base.cz * s);
      g.add(m); return g;
    },
    // the same shape as buildFigure's result: a team ring, the figure, hit area and ring
    build(m, r, team) {
      const kind = kindOf(m), c = cache[m.uid][kind];
      const g = new THREE.Group();
      // the sculpted base replaces the code base; only the team-colour ring stays, as on every base
      g.add(part(G3.tor(r * .99, .02, Math.PI * 2), M(team, { roughness: .45, metalness: .2 }), 0, .01, 0, Math.PI / 2));
      // body sits at .13 so that setProne() (which moves body by .13 or .25) still stands the figure on the table
      const body = new THREE.Group(); body.position.y = .13; g.add(body);
      const holder = new THREE.Group(); holder.position.y = -.13 - SINK; body.add(holder);   // the sculpted base sits at table level
      const s = 2 * r / c.base.diam;   // the base is drawn at its rule size: 25 mm is 1 game unit across, a horse's 40 mm more
      const far = c.far.clone(true);
      // until the close-up file has loaded, the far model stands in for it
      const close = (c.close || c.far).clone(true);
      far.scale.setScalar(s); close.scale.setScalar(s);
      // the base disc, not the whole figure, sits on the centre of the ring
      const b = c.base, pf = [-b.cx * s, -b.minY * s, -b.cz * s];
      far.position.set(pf[0], pf[1], pf[2]);
      if (c.close) { const cb = c.closeBase, sc = 2 * r / cb.diam; close.scale.setScalar(sc); close.position.set(-cb.cx * sc, -cb.minY * sc, -cb.cz * sc); }
      else close.position.set(pf[0], pf[1], pf[2]);
      close.visible = false;
      holder.add(far); holder.add(close);
      // the Lothlórien banner (the cloth is picked as in models.js), on the back of a sculpt that has none
      if (m.gear && m.gear.banner && kind !== 'banner') bannerPole(holder, Object.assign({}, m.gear, { bannerKind: 'lorien' }));
      g.userData.lod = { far, close }; g.userData.holder = holder; g.userData.key = m.uid + '|' + kind; g.userData.r = r;
      g.userData.upgraded = !!c.close;
      live.add(g);
      const hh = m.height + .1;
      const hit = new THREE.Mesh(G3.cyl(r, r, hh, 12), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = hh / 2; hit.userData.mid = m.id; g.add(hit); g.userData.hit = hit;
      const ring = new THREE.Mesh(new THREE.RingGeometry(r + .07, r + .2, 48),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring); g.userData.ring = ring;
      g.userData.body = body;
      return g;
    },
    // called every frame with the camera: close-up version only near the camera, and its file is fetched then
    lod(camera) {
      for (const g of live) {
        if (!g.parent) { live.delete(g); continue; }
        g.getWorldPosition(tmpV);
        const near = camera.position.distanceTo(tmpV) < NEAR;
        if (near && !g.userData.asked) {
          g.userData.asked = true;
          const [uid, kind] = g.userData.key.split('|');
          FigModel.upgradeClose(uid, kind);
        }
        g.userData.lod.close.visible = near;
        g.userData.lod.far.visible = !near;
      }
    }
  };
  window.FigModel = FigModel;
})();
