/* Sculpted figure models (GLB files kept in models/, which are not in the repository).
   Only units listed in FILES use them. Until a file has loaded, or if it is missing, the
   code-built figure from models.js is used, so nothing depends on these files. */
(function () {
  // the far version is the default (for the table); ?closefig in the address uses the close-up version
  // baseDiam: the sculpted base measured in the file's own units (metres for the first model, game units for the Meshy quad model)
  const FILES = { lor_w: /closefig/.test(location.search) ? { url: 'models/archer_close_1k.glb', baseDiam: 0.0183 } : { url: 'models/archer_far_512.glb', baseDiam: 1.08 } };
  // the rules' 25 mm base is 2 * r = 1 game unit across (r = base / 50, see game.js)
  const GAME_BASE_DIAM = 1.0;
  const cache = {};
  const FigModel = {
    ready(uid) { return !!cache[uid]; },
    load() {
      if (!window.THREE || !THREE.GLTFLoader) return Promise.resolve();
      return Promise.all(Object.entries(FILES).map(([uid, f]) => new Promise(res => {
        new THREE.GLTFLoader().load(f.url, gl => { cache[uid] = { scene: gl.scene, baseDiam: f.baseDiam }; res(); }, undefined, () => res());
      })));
    },
    // the same shape as buildFigure's result: base, body (the figure), hit area, ring
    build(m, r, team) {
      const g = new THREE.Group();
      // the sculpted base replaces the code base; only the team-colour ring stays, as on every base
      g.add(part(G3.tor(r * .99, .02, Math.PI * 2), M(team, { roughness: .45, metalness: .2 }), 0, .01, 0, Math.PI / 2));
      const body = new THREE.Group(); g.add(body);
      const fig = cache[m.uid].scene.clone(true);    // shares the geometry and textures of the loaded file
      fig.scale.setScalar(GAME_BASE_DIAM / cache[m.uid].baseDiam);
      body.add(fig);
      const hh = m.height + .1;
      const hit = new THREE.Mesh(G3.cyl(r, r, hh, 12), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = hh / 2; hit.userData.mid = m.id; g.add(hit); g.userData.hit = hit;
      const ring = new THREE.Mesh(new THREE.RingGeometry(r + .07, r + .2, 48),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring); g.userData.ring = ring;
      g.userData.body = body;
      return g;
    }
  };
  window.FigModel = FigModel;
})();
