/* Sculpted figure models (GLB files kept in models/, which are not in the repository).
   Only the units in FILES use them, and only the models that carry a bow. Until a file has
   loaded, or if it is missing, the code-built figure from models.js is used. Every copy of a
   unit shares the geometry and textures of one loaded file. The close-up version is shown only
   near the camera; the far version is used on the table. */
(function () {
  // baseDiam: the sculpted base in the file's own units (metres for the first model, game units for the quad model)
  // one kind of model per weapon: an archer with a bow, a spearman with a spear, a swordsman otherwise
  // the armoured Elf warriors of the lists that have them (the lightly dressed Lothlorien Warrior and the
  // Wood Elf Sentinel keep their code-built figures). The same three files serve every unit listed here.
  const SETS = {
    archer: { far: 'models/archer_far_512.glb', close: 'models/archer_close_1k.glb', baseDiam: 1.08 },
    sword:  { far: 'models/sword_far_512.glb',  close: 'models/sword_1k.glb',       baseDiam: 1.10 },
    spear:  { far: 'models/spear_far_512.glb',  close: 'models/spear_1k.glb',       baseDiam: 0.075 }
  };
  const UNITS_WITH = ['gal_w', 'guard_gc', 'riv_w'];
  // the green cloth turns blue for the High Elves (Rivendell and Lindon); the Galadhrim keep green
  const BLUE = { riv_w: true };
  const FILES = {};
  for (const u of UNITS_WITH) FILES[u] = SETS;
  // gear that the sculpted figures do not show (a banner, horn or drum): those figures stay code-built
  const NOT_SHOWN = ['banner', 'horn', 'drum'];
  const NEAR = 6;                  // distance (game units) at which the close-up version takes over
  // a copy of a loaded scene whose materials turn the green cloth blue (only above the base, so the moss stays green)
  function tinted(scene, blue) {
    const s = scene.clone(true);
    const box = new THREE.Box3().setFromObject(s);
    const thr = box.min.y + .1 * (box.max.y - box.min.y);
    s.traverse(o => {
      if (!o.isMesh) return;
      const mat = o.material.clone();
      mat.customProgramCacheKey = () => 'figtint' + (blue ? 1 : 0);
      mat.onBeforeCompile = sh => {
        sh.uniforms.uThr = { value: thr };
        sh.uniforms.uBlue = { value: blue ? 1 : 0 };
        sh.vertexShader = 'varying float vObjY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObjY = position.y;');
        sh.fragmentShader = 'uniform float uThr; uniform float uBlue; varying float vObjY;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          if (uBlue > .5 && vObjY > uThr) {
            vec3 c = diffuseColor.rgb;
            float gm = step(c.r, c.g) * step(c.b, c.g) * smoothstep(.004, .03, c.g - max(c.r, c.b));
            vec3 L = vec3(dot(c, vec3(.3, .59, .11)));
            diffuseColor.rgb = mix(c, clamp(L * vec3(.32, .58, 1.1), 0., 1.), gm);
          }`);
      };
      o.material = mat;
    });
    return s;
  }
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
      if (m.on != null || !cache[m.uid] || !cache[m.uid][kindOf(m)]) return false;
      return !(m.gear && NOT_SHOWN.some(k => m.gear[k]));
    },
    // resolves when every file has loaded (or failed); set by load()
    loaded: Promise.resolve(),
    load() {
      // files cannot be fetched from file:// pages, so the code-built figures are used there (no error is logged)
      if (location.protocol === 'file:' || !window.THREE || !THREE.GLTFLoader) return Promise.resolve();
      const byUrl = {};
      const loadOne = url => byUrl[url] || (byUrl[url] = new Promise(res => new THREE.GLTFLoader().load(url, gl => res(gl.scene), undefined, () => res(null))));
      const all = Promise.all(Object.entries(FILES).map(([uid, f]) => {
        return Promise.all(Object.entries(f).map(([kind, k]) => Promise.all([loadOne(k.far), loadOne(k.close)]).then(([far, close]) => {
          if (far) { const blue = !!BLUE[uid]; cache[uid] = cache[uid] || {}; cache[uid][kind] = { far: tinted(far, blue), close: tinted(close || far, blue), baseDiam: k.baseDiam }; }
        })));
      }));
      FigModel.loaded = all;
      return all;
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
