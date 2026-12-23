/* Sculpted figure models (GLB files kept in models/, which are not in the repository).
   Only the units in FILES use them, and only the models that carry a bow. Until a file has
   loaded, or if it is missing, the code-built figure from models.js is used. Every copy of a
   unit shares the geometry and textures of one loaded file. The close-up version is shown only
   near the camera; the far version is used on the table. */
(function () {
  // baseDiam: the sculpted base in the file's own units (metres for the first model, game units for the quad model)
  // one kind of model per weapon: an archer with a bow, a spearman with a spear, a swordsman otherwise
  const FILES = {
    lor_w: {
      archer:  { far: 'models/archer_far_512.glb', close: 'models/archer_close_1k.glb', baseDiam: 1.08 },
      sword:   { far: 'models/sword_far_512.glb',  close: 'models/sword_1k.glb',       baseDiam: 1.10 },
      spear:   { far: 'models/spear_far_512.glb',  close: 'models/spear_1k.glb',       baseDiam: 0.075 }
    }
  };
  const NEAR = 6;                  // distance (game units) at which the close-up version takes over
  const cache = {};
  // which sculpted model a figure takes, from its gear (bow first, then spear, else sword)
  function kindOf(m) {
    const mt = m.gear && m.gear.missile && typeof MISSILES !== 'undefined' ? MISSILES[m.gear.missile] : null;
    if (mt && mt.bow) return 'archer';
    if (m.gear && (m.gear.spear || m.gear.woodSpear)) return 'spear';
    return 'sword';
  }
  const live = new Set();          // figure groups made from a sculpted model, for the level-of-detail check
  const tmpV = new THREE.Vector3();
  const FigModel = {
    ready(uid) { return !!cache[uid]; },
    // a figure is drawn sculpted only if its kind of model is loaded and it stands on its own base
    applies(m) {
      return m.on == null && !!(cache[m.uid] && cache[m.uid][kindOf(m)]);
    },
    load() {
      // files cannot be fetched from file:// pages, so the code-built figures are used there (no error is logged)
      if (location.protocol === 'file:' || !window.THREE || !THREE.GLTFLoader) return Promise.resolve();
      return Promise.all(Object.entries(FILES).map(([uid, f]) => {
        const loadOne = url => new Promise(res => new THREE.GLTFLoader().load(url, gl => res(gl.scene), undefined, () => res(null)));
        return Promise.all(Object.entries(f).map(([kind, k]) => Promise.all([loadOne(k.far), loadOne(k.close)]).then(([far, close]) => {
          if (far) { cache[uid] = cache[uid] || {}; cache[uid][kind] = { far, close: close || far, baseDiam: k.baseDiam }; }
        })));
      }));
    },
    // the same shape as buildFigure's result: a team ring, the figure, hit area and ring
    build(m, r, team) {
      const c = cache[m.uid][kindOf(m)];
      const g = new THREE.Group();
      // the sculpted base replaces the code base; only the team-colour ring stays, as on every base
      g.add(part(G3.tor(r * .99, .02, Math.PI * 2), M(team, { roughness: .45, metalness: .2 }), 0, .01, 0, Math.PI / 2));
      // body sits at .13 so that setProne() (which moves body by .13 or .25) still stands the figure on the table
      const body = new THREE.Group(); body.position.y = .13; g.add(body);
      const holder = new THREE.Group(); holder.position.y = -.13; body.add(holder);   // the sculpted base sits at table level
      const s = 1 / c.baseDiam;        // the 25 mm base is 1 game unit across
      const far = c.far.clone(true), close = c.close.clone(true);
      far.scale.setScalar(s); close.scale.setScalar(s);
      close.visible = false;
      holder.add(far); holder.add(close);
      g.userData.lod = { far, close };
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
    // called every frame with the camera: close-up version only near the camera
    lod(camera) {
      for (const g of live) {
        if (!g.parent) { live.delete(g); continue; }
        g.getWorldPosition(tmpV);
        const near = camera.position.distanceTo(tmpV) < NEAR;
        g.userData.lod.close.visible = near;
        g.userData.lod.far.visible = !near;
      }
    }
  };
  window.FigModel = FigModel;
})();
