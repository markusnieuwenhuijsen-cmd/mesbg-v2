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
  // THE TABLE is split by army: each js/figs/<army>.js adds its units with FigFiles.add(). A unit key -> its sculpted
  // files by kind ('archer', 'spear', 'sword'; 'hero' for a named hero on foot, 'mounted' for the same hero on his
  // horse, 'banner', 'mirror', 'twohand' for a two-handed weapon; 'foot' for a rider who lost his horse, when his
  // other kinds are on horseback). 'own' lists the gear that may be drawn without a sculpt of its own ('sculptBanner': the
  // sculpt holds the banner), and pick(m) may name the kind when the wargear decides it. A kind without files leaves that figure code-built. To add a model: add its GLB files
  // to models/, then one entry in the army's file. The base disc is measured from each file, so no size is typed in.
  const FILES = {};
  window.FigFiles = {
    SETS, BLUE_SETS,
    // two armies can share a unit: the kinds of both are kept, and where both have the same kind the last one counts
    add(table) { for (const uid of Object.keys(table)) FILES[uid] = Object.assign({}, FILES[uid], table[uid]); },
    table: () => FILES
  };
  // gear that the sculpted figures do not show (a banner, horn or drum): those figures stay code-built
  const NOT_SHOWN = ['banner', 'horn', 'drum'];
  const CARRIES_BANNER = ['banner', 'mountedBanner'];   // the kinds whose sculpt holds a banner itself
  const NOT_FILES = ['own', 'pick', 'seats'];                    // entries of a unit in the table that are not a kind of model
  const bannedKnight = m => m.uid === 'gal_knight' && kindOf(m).indexOf('mounted') === 0;   // his sculpt has no banner: one is added
  const NEAR = 6;                  // distance (game units) at which the close-up version takes over
  const cache = {};                // cache[uid][kind] = { far, base, close, closeBase, url }
  const byUrl = {};                // one download per file
  const live = new Set();          // figure groups made from a sculpted model
  const tmpV = new THREE.Vector3();
  // the base disc of a loaded file: its centre and its width, from the lowest slice of the mesh (the cloak and
  // horse above it are ignored). Returned in the file's own units.
  function measure(scene) {
    // a file whose base was made to the rule size holds it as a node of its own: only that node counts, because a
    // trunk or a tail that hangs low beside the base would make it look wider
    let disc = null;
    scene.updateMatrixWorld(true); scene.traverse(o => { if (!disc && /^uniform_base/.test(o.name)) disc = o; });
    if (disc) scene = disc;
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
    // the files are packed (tools/pack_models.mjs): this decoder unpacks their meshes
    const loader = new THREE.GLTFLoader(); if (window.MeshoptDecoder) loader.setMeshoptDecoder(MeshoptDecoder);
    // a download that fails (a phone that loses its connection for a moment) is tried twice more, and again when the unit is next asked for
    const get = again => new Promise(res => loader.load(url, gl => res(gl.scene), undefined, () => {
      if (again.length) return setTimeout(() => get(again.slice(1)).then(res), again[0]);
      delete byUrl[url]; res(null);
    }));
    return byUrl[url] || (byUrl[url] = get([1000, 4000]));
  }
  // which sculpted model a figure takes, from its gear (bow first, then spear, else sword)
  function kindOf(m) {
    // a War Beast whose sculpt has its Commander in the saddle, for as long as someone rides it
    if (FILES[m.uid] && FILES[m.uid].ridden) return m.ridden || (window.WT_RIDDEN && WT_RIDDEN(m)) ? 'ridden' : 'hero';
    const F = FILES[m.uid] || {};
    // a unit whose sculpts depend on its wargear names the kind itself (pick in its js/figs file)
    const pk = F.pick && m.gear ? F.pick(m) : null;
    if (pk && F[pk]) return pk;
    // a rider who lost his horse: his model on foot (kind 'foot'), when his other kinds are sculpted on horseback
    if (F.foot && !(m.mount && m.mount.alive)) return 'foot';
    // a mounted rider with a banner in place of the lance: its own sculpt (kind 'mountedBanner'), if it has one
    if (m.mount && m.mount.alive && m.gear && m.gear.banner && FILES[m.uid] && FILES[m.uid].mountedBanner) return 'mountedBanner';
    if (m.mount && m.mount.alive && FILES[m.uid] && FILES[m.uid].beast && (MOUNTS[m.mount.key] || {}).look === 'fellbeast') return 'beast';
    if (m.mount && m.mount.alive && FILES[m.uid] && FILES[m.uid].mounted) return m.gear && m.gear.missile ? 'mounted' : (FILES[m.uid].mountedSh ? 'mountedSh' : 'mounted');
    // a weapon option with its own sculpt (Azog's Stone Flail, the Gundabad Troll's Scythe Gauntlets)
    for (const k of ['flail', 'scythe']) if (m.gear && m.gear[k] && FILES[m.uid] && FILES[m.uid][k]) return k;
    if (m.gear && m.gear.banner && FILES[m.uid] && FILES[m.uid].banner) return 'banner';
    // a drum on the gear: the drummer's own model carries the drum (its file is kind 'drum')
    if (m.gear && m.gear.drum && FILES[m.uid] && FILES[m.uid].drum) return 'drum';
    if (FILES[m.uid] && FILES[m.uid].hero) return 'hero';
    const mt = m.gear && m.gear.missile && typeof MISSILES !== 'undefined' ? MISSILES[m.gear.missile] : null;
    if (mt && mt.bow) return 'archer';
    if (m.gear && (m.gear.spear || m.gear.woodSpear)) return 'spear';
    // a two-handed weapon takes its own model, when the unit has one (its sword kind stays one-handed)
    if (m.gear && m.gear.twoH && FILES[m.uid] && FILES[m.uid].twohand) return 'twohand';
    if (m.gear && m.gear.shield && FILES[m.uid] && FILES[m.uid].shield) return 'shield';
    return 'sword';
  }
  // the units a figure can turn into during the battle, so their files are there in time: the other form of a
  // Skin-changer, the Goblin Warriors who are thrown from a Warg Marauder, and the Hero who is thrown from his Chariot
  function laterUnits(uid) {
    const u = typeof UNITS !== 'undefined' && UNITS[uid];
    return [u && u.form, uid === 'warg_marauder' && 'gob_w', uid === 'iron_hills_captain_chariot' && 'iron_hills_captain', uid === 'radagast_sleigh' && 'radagast_tc'].filter(Boolean);
  }
  // how far the sculpted figure sinks into the table: its shared base then rests on the grass, not above it
  const SINK = 0;
  const hideBase = scene => scene.traverse(o => { if (/^(uniform_base|grass_top)/.test(o.name)) o.visible = false; });
  const FigModel = {
    // where a rider stands on a sculpted War Beast, [x, z, height]; null when the Beast is code-built. This is only where he is
    // drawn: line of sight and falls keep the seats in the unit's data
    seat(m, beast) {
      const seats = beast && (FILES[beast.uid] || {}).seats;
      return seats && FigModel.applies(beast) ? seats[Math.min(m.seat || 0, seats.length - 1)] : null;
    },
    // another file (js/figs-*.js) adds the sculpted units of its army: spec maps kind -> {far, close}
    register(uid, spec) { FILES[uid] = Object.assign({}, FILES[uid] || {}, spec); },
    ready(uid) { return !!cache[uid]; },
    // a figure is drawn sculpted only if its kind of model is loaded and it stands on its own base
    applies(m) {
      return !!cache[m.uid] && !!cache[m.uid][kindOf(m)] && FigModel.covers(m);
    },
    // true when the file table has a model for this figure with this gear (whether it has loaded or not)
    covers(m) {
      if (!FILES[m.uid] || !FILES[m.uid][kindOf(m)]) return false;
      // the banner bearer's model carries its own banner; every other banner figure stays code-built
      // a Galadhrim Knight with a banner, mounted, takes the sword and shield model; the banner is added on its pole
      const own = FILES[m.uid].own || [];
      if (kindOf(m) === 'foot') return true;   // a banner is added on its pole
      return !(m.gear && NOT_SHOWN.some(k => m.gear[k] && !own.includes(k) && !(k === 'banner' && (CARRIES_BANNER.includes(kindOf(m)) || bannedKnight(m))) && !(k === 'drum' && kindOf(m) === 'drum')));
    },
    // true for a rider who is already part of his War Beast's sculpt: he gets no figure of his own while he is in the saddle
    aboard(m) { const b = m.on != null && window.WT_MODEL ? WT_MODEL(m.on) : null; return !!(b && FILES[b.uid] && FILES[b.uid].ridden && b.cmd === m.id && FigModel.applies(b)); },
    // for tests: how wide the base disc of a loaded file is, in the file's own units (1 = 1 inch); null when it has not loaded
    baseWidth(uid, kind) { const c = cache[uid] && cache[uid][kind]; return c ? c.base.diam : null; },
    // resolves when the files asked for so far have loaded (or failed)
    loaded: Promise.resolve(),
    // loads the far files of the units in a battle (uids: the unit keys of its figures)
    load(uids) {
      // files cannot be fetched from file:// pages, so the code-built figures are used there (no error is logged)
      if (location.protocol === 'file:' || !window.THREE || !THREE.GLTFLoader) return Promise.resolve();
      const list = [];
      for (const uid of new Set([...uids, ...uids.flatMap(laterUnits)])) {
        if (!FILES[uid]) continue;
        for (const [kind, k] of Object.entries(FILES[uid])) if (!NOT_FILES.includes(kind) && !(cache[uid] && cache[uid][kind])) list.push([uid, kind, k]);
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
      return Object.keys(FILES[uid]).some(kind => !NOT_FILES.includes(kind) && !(cache[uid] && cache[uid][kind]));
    },
    // true when a figure is drawn differently now than when it was built (a mount was lost, or a file has arrived)
    stale(m, g) {
      const want = FigModel.aboard(m) ? 'aboard' : FigModel.applies(m) ? m.uid + '|' + kindOf(m) : null;
      const have = g && (g.userData.lod || g.userData.key === 'aboard') ? g.userData.key : null;
      return want !== have || (!!want && want !== 'aboard' && g.userData.aboard !== (m.on != null));
    },
    // loads the close-up file of one kind once; figures already on the table get it when it arrives
    upgradeClose(uid, kind) {
      const c = cache[uid] && cache[uid][kind];
      if (!c || c.close || c.closing) return;
      c.closing = true;
      gltf(c.url.close).then(scene => {
        if (!scene) { c.closing = false; return; }
        c.close = scene; c.closeBase = measure(scene);
        for (const g of live) {
          const ud = g.userData;
          if (ud.key !== uid + '|' + kind || ud.upgraded || !g.parent) continue;
          ud.upgraded = true;
          const old = ud.lod.close, nc = scene.clone(true);
          const sc = 2 * ud.r / c.closeBase.diam; nc.scale.setScalar(sc); nc.position.set(-c.closeBase.cx * sc, -c.closeBase.minY * sc, -c.closeBase.cz * sc); nc.visible = old.visible;
          if (ud.aboard) hideBase(nc);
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
    // a rider in the sculpt of his War Beast: only the area to click on and the selection ring
    buildAboard(m, r) {
      const g = new THREE.Group(), body = new THREE.Group(); body.position.y = .13; g.add(body); g.userData.body = body; g.userData.key = 'aboard';
      const hit = new THREE.Mesh(G3.cyl(r, r, m.height + .1, 12), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = m.height / 2 + .05; hit.userData.mid = m.id; g.add(hit); g.userData.hit = hit;
      const ring = new THREE.Mesh(new THREE.RingGeometry(r + .07, r + .2, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring); g.userData.ring = ring;
      return g;
    },
    // the same shape as buildFigure's result: a team ring, the figure, hit area and ring
    build(m, r, team) {
      const kind = kindOf(m), c = cache[m.uid][kind];
      const g = new THREE.Group();
      // the sculpted base replaces the code base; only the team-colour ring stays, as on every base
      const aboard = m.on != null;   // a rider on a War Beast stands on its deck: no base and no ring under him
      if (!aboard) g.add(part(G3.tor(r * .99, .02, Math.PI * 2), M(team, { roughness: .45, metalness: .2 }), 0, .01, 0, Math.PI / 2));
      // body sits at .13 so that setProne() (which moves body by .13 or .25) still stands the figure on the table
      const body = new THREE.Group(); body.position.y = .13; g.add(body);
      const holder = new THREE.Group(); holder.position.y = -.13 - SINK; body.add(holder);   // the sculpted base sits at table level
      const s = 2 * r / c.base.diam;   // the base is drawn at its rule size: 25 mm is 1 game unit across, a horse's 40 mm more
      const far = c.far.clone(true);
      // until the close-up file has loaded, the far model stands in for it
      const close = (c.close || c.far).clone(true);
      far.scale.setScalar(s); close.scale.setScalar(s);
      if (aboard) { hideBase(far); hideBase(close); }
      // the base disc, not the whole figure, sits on the centre of the ring
      const b = c.base, pf = [-b.cx * s, -b.minY * s, -b.cz * s];
      far.position.set(pf[0], pf[1], pf[2]);
      if (c.close) { const cb = c.closeBase, sc = 2 * r / cb.diam; close.scale.setScalar(sc); close.position.set(-cb.cx * sc, -cb.minY * sc, -cb.cz * sc); }
      else close.position.set(pf[0], pf[1], pf[2]);
      close.visible = false;
      holder.add(far); holder.add(close);
      // a banner in the cloth of its army, on the back of a sculpt that has none ('sculptBanner' in own: this sculpt has one)
      if (m.gear && m.gear.banner && !CARRIES_BANNER.includes(kind) && !(FILES[m.uid].own || []).includes('sculptBanner')) bannerPole(holder, { bannerKind: bannerKindOf(m) });
      g.userData.lod = { far, close }; g.userData.holder = holder; g.userData.key = m.uid + '|' + kind; g.userData.r = r; g.userData.aboard = aboard;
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
  // for tests: which kind of figure a model gets, and the file table, without loading any file
  FigModel.kindOf = kindOf;
  window.FigModel = FigModel;
})();
