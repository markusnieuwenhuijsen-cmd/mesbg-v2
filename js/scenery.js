/* War Table – how the scenery looks: leaves, stones, logs, grass, water and the land round the table.
   Nothing in this file is a rule. Sight and movement are worked out with the plain shapes that js/game/01-terrain-scene.js
   makes (losMeshes) and with the lists of js/maps.js. Those shapes stay in the scene but are not drawn; what is drawn here
   keeps to the same outline, so a player can trust his eyes. This file has its own random numbers for the same reason: the
   rules' shapes must not change when the dressing does. js/game/01-terrain-scene.js calls it through window.SCENERY.
   A function around it all, not a bare block: functions in a bare block would still become global names. */
(() => {
  const rng = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const time = { value: 0 };   // seconds, shared by everything that moves in the wind
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const texture = (w, h, draw, wrap) => { const t = new THREE.CanvasTexture(canvas(w, h, draw)); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

  /* ---------- a builder that puts many small pieces in one mesh, so they cost one draw call ---------- */
  function Pile() { this.p = []; this.n = []; this.u = []; this.c = []; }
  Pile.prototype = {
    tri(a, b, c, na, nb, nc, ua, ub, uc, ca, cb = ca, cc = ca) {
      for (const v of [a, b, c]) this.p.push(v.x, v.y, v.z);
      for (const v of [na, nb, nc]) this.n.push(v.x, v.y, v.z);
      this.u.push(...ua, ...ub, ...uc); this.c.push(...ca, ...cb, ...cc);
    },
    // a flat card with its middle at c, along the half axes ax and ay; n is the way it catches the light
    card(c, ax, ay, n, lo, hi = lo, foot = 1) {   // foot: how wide the lower end is
     
      const at = (i, j) => new V3(c.x + ax.x * i + ay.x * j, c.y + ax.y * i + ay.y * j, c.z + ax.z * i + ay.z * j);
      const a = at(-foot, -1), b = at(foot, -1), d = at(1, 1), e = at(-1, 1);
      this.tri(a, b, d, n, n, n, [0, 0], [1, 0], [1, 1], lo, lo, hi); this.tri(a, d, e, n, n, n, [0, 0], [1, 1], [0, 1], lo, hi, hi);
    },
    // any three.js geometry, placed by a matrix; col is a colour or a function of the place and normal of a corner
    add(geo, m, col, uv) {
      const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, nm = new THREE.Matrix3().getNormalMatrix(m), v = new V3(), n = new V3();
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(...(typeof col === 'function' ? col(v, n) : col));
        if (uv) this.u.push(U.getX(i) * uv[0], U.getY(i) * uv[1]); else this.u.push(U.getX(i), U.getY(i));
      }
      if (g !== geo) g.dispose();
    },
    get empty() { return !this.p.length; },
    geometry() {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g;
    },
    mesh(mat) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = m.receiveShadow = true; return m; }
  };
  const rgb = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));

  /* ---------- pictures ---------- */
  // a spray of leaves, grey so that the colour of the tree can be laid over it
  const leafTex = texture(256, 256, (x, w) => {
    const r = rng(3); x.translate(w / 2, w / 2);
    for (let i = 0; i < 95; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * w * .4, v = 120 + i * .85 + r() * 40 | 0;
      x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.rotate(a + (r() - .5) * 1.8); const L = 13 + r() * 9, b = L * .42;
      x.fillStyle = `rgb(${v},${v},${v * .92 | 0})`; x.beginPath(); x.moveTo(-L, 0); x.quadraticCurveTo(0, -b * 2, L, 0); x.quadraticCurveTo(0, b * 2, -L, 0); x.fill();
      x.strokeStyle = 'rgba(40,40,30,.45)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-L, 0); x.lineTo(L * .8, 0); x.stroke(); x.restore();
    }
  });
  // a pine branch: a stem with needles, tip upwards in the picture
  const needleTex = texture(256, 256, (x, w) => {
    const r = rng(8); x.lineCap = 'round';
    const branch = (x0, y0, a, L, s) => { const ex = x0 + Math.cos(a) * L, ey = y0 + Math.sin(a) * L; x.strokeStyle = '#6b6152'; x.lineWidth = 3.4 * s; x.beginPath(); x.moveTo(x0, y0); x.lineTo(ex, ey); x.stroke();
      for (let t = .04; t < 1; t += .022) for (const g of [-1, 1]) { const v = 120 + r() * 115 | 0, q = a + g * (.75 + r() * .35), l = (17 + r() * 9) * s * (1.1 - t * .45); x.strokeStyle = `rgb(${v},${v},${v * .95 | 0})`; x.lineWidth = 2.8; x.beginPath(); x.moveTo(x0 + (ex - x0) * t, y0 + (ey - y0) * t); x.lineTo(x0 + (ex - x0) * t + Math.cos(q) * l, y0 + (ey - y0) * t + Math.sin(q) * l); x.stroke(); } };
    const up = -Math.PI / 2;
    for (const [t, g] of [[.02, 1], [.12, -1], [.24, 1], [.36, -1], [.5, 1], [.62, -1]]) branch(w / 2, w * (.98 - t * .9), up + g * .95, w * (.5 - t * .42), .95);
    branch(w / 2, w * .99, up, w * .93, 1.05);
  });
  const barkTex = texture(128, 256, (x, w, h) => {
    const r = rng(4); x.fillStyle = '#a89a8a'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) { const v = 60 + r() * 140 | 0; x.strokeStyle = `rgba(${v},${v * .93 | 0},${v * .84 | 0},.55)`; x.lineWidth = 1 + r() * 4; let a = r() * w, b = r() * h; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 4; k++) x.lineTo(a += (r() - .5) * 8, b += 10 + r() * 18); x.stroke(); }
  }, true);
  // the face of one dressed stone: worn, with dark edges where the mortar is
  const blockTex = texture(256, 256, (x, w) => {
    const r = rng(12); x.fillStyle = '#b9b3a6'; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 240; i++) { const v = 130 + r() * 95 | 0; x.fillStyle = `rgba(${v},${v * .97 | 0},${v * .9 | 0},.22)`; x.beginPath(); x.ellipse(r() * w, r() * w, 6 + r() * 26, 4 + r() * 14, r() * 3, 0, 7); x.fill(); }
    for (let i = 0; i < 1500; i++) { x.fillStyle = r() < .5 ? 'rgba(50,46,38,.22)' : 'rgba(250,245,230,.2)'; x.fillRect(r() * w, r() * w, 2, 2); }
    for (let i = 0; i < 5; i++) { let a = r() * w, b = r() * w; x.strokeStyle = 'rgba(55,50,42,.4)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 5; k++) x.lineTo(a += (r() - .3) * 30, b += (r() - .5) * 30); x.stroke(); }
    for (let i = 0; i < 12; i++) { x.strokeStyle = `rgba(40,35,28,${.03 + i * .008})`; x.lineWidth = (12 - i) * 2.6; x.strokeRect(0, 0, w, w); }
  });

  /* ---------- materials ---------- */
  // matt things use the Lambert material: it looks the same here and is much cheaper to draw than the Standard one
  const SWAY = `float swayT = windTime * 1.3 + position.x * .7 + position.z * .5;`;
  /* leaves: seen from both sides, but always lit as part of the round crown they belong to; they stir a little in the wind */
  function leafy(tex, sway) {
    const m = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => {
      sh.uniforms.windTime = time;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float windTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${SWAY} transformed.x += sin(swayT) * ${sway}; transformed.z += cos(swayT * .83) * ${sway};`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    };
    return m;
  }
  const leafMat = leafy(leafTex, '.025'), needleMat = leafy(needleTex, '.018');
  const barkMat = new THREE.MeshLambertMaterial({ map: barkTex, vertexColors: true });
  const blockMat = new THREE.MeshLambertMaterial({ map: blockTex, vertexColors: true });

  /* ---------- trees ---------- */
  const turn = (v, q) => v.clone().applyQuaternion(q);
  // the dark heart of a tree throws its shadow; the leaves neither throw nor catch any, which halves the work for a wood
  const leaves = (P, mat) => { const m = P.mesh(mat); m.castShadow = m.receiveShadow = false; return m; };
  /* the crown of a broadleaf tree: sprays of leaves over each of the round shapes that block sight, with a dark heart
     so that light does not fall through where a sight line does not */
  function crown(blobs, tones, seed) {
    const r = rng(seed), P = new Pile(), mid = blobs.reduce((a, b) => a.add(b.at), new V3()).divideScalar(blobs.length);
    const lowest = Math.min(...blobs.map(b => b.at.y - b.r)), highest = Math.max(...blobs.map(b => b.at.y + b.r));
    blobs.forEach((b, bi) => {
      const n = Math.round(50 * b.r * b.r), tone = rgb(tones[bi % tones.length], 2.7);
      for (let i = 0; i < n; i++) {
        const y = 1 - 2 * (i + .5) / n, a = i * 2.39996 + r() * .5, s = Math.sqrt(1 - y * y), out = new V3(Math.cos(a) * s, y, Math.sin(a) * s);
        const at = b.at.clone().addScaledVector(out, b.r * (.8 + r() * .14));
        if (blobs.some(o => o !== b && at.distanceTo(o.at) < o.r * .6)) continue;   // hidden inside a neighbour
        const lean = out.clone().add(new V3(r() - .5, r() - .5, r() - .5).multiplyScalar(1.1)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), lean).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), r() * 6.28));
        const size = .31 + r() * .13, light = out.clone().multiplyScalar(.6).add(at.clone().sub(mid).normalize()).normalize();
        const k = (.55 + .6 * (at.y - lowest) / (highest - lowest)) * (.8 + r() * .4), warm = r() * .22;
        P.card(at, turn(new V3(size, 0, 0), q), turn(new V3(0, size, 0), q), light, [tone[0] * k * (1 + warm), tone[1] * k, tone[2] * k * (1 - warm)]);
      }
    });
    const heart = new Pile(), ico = new THREE.IcosahedronGeometry(1, 1); for (const b of blobs) heart.add(ico, mat4(b.at.x, b.at.y, b.at.z, 0, 0, 0, b.r * .84), rgb(tones[0], 1.2)); ico.dispose();
    return [leaves(P, leafMat), heart.mesh(barkMat)];
  }
  /* a pine: branches that hang down over each of the cones that block sight; snow lies on them on a snowy map */
  function pine(tiers, tones, snow, seed) {
    const r = rng(seed), P = new Pile(), heart = new Pile();
    tiers.forEach((t, ti) => {   // t: middle of the cone, its radius and height
      const top = t.at.y + t.h / 2, n = Math.round(9 + t.r * 13), tone = rgb(tones[ti % tones.length], 3), slope = Math.atan2(t.h, t.r);
      for (const [from, to, dark] of [[0, 1, 1], [.0, .62, .85]]) for (let i = 0; i < n * (to < 1 ? .6 : 1); i++) {
        const a = i / (n * (to < 1 ? .6 : 1)) * 6.283 + r() * .3 + ti, out = new V3(Math.cos(a), 0, Math.sin(a)), L = t.r * (to - from) * (.94 + r() * .1);
        // from the stem at the top of the cone, down along its side to the rim
        const drop = Math.tan(slope) * (.94 + r() * .06), p0 = new V3(t.at.x, top - .04, t.at.z), p1 = p0.clone().addScaledVector(out, L).addScaledVector(UP, -L * drop);
        const axis = p1.clone().sub(p0).multiplyScalar(.5), side = new V3(-out.z, 0, out.x).multiplyScalar(.2 + t.r * .25), nrm = out.clone().multiplyScalar(Math.sin(slope)).addScaledVector(UP, Math.cos(slope) + .25).normalize();
        side.addScaledVector(UP, (r() - .5) * .16);
        const k = dark * (.75 + r() * .45), lo = [tone[0] * k * .55, tone[1] * k * .55, tone[2] * k * .55], hi = snow ? mix([tone[0] * k, tone[1] * k, tone[2] * k], [1.2, 1.28, 1.38], r() * .6) : [tone[0] * k * 1.1, tone[1] * k * 1.1, tone[2] * k];
        P.card(p0.clone().add(p1).multiplyScalar(.5), side, axis, nrm, lo, hi, from ? 1 : .22);
        if (snow && to === 1 && i % 3 === 0) { const c = p0.clone().lerp(p1, .5 + r() * .3).addScaledVector(nrm, .05); P.card(c, side.clone().multiplyScalar(.85), axis.clone().multiplyScalar(.5), UP, [1.3, 1.36, 1.45]); }
      }
      const cone = new THREE.ConeGeometry(t.r * .74, t.h * .9, 9); heart.add(cone, mat4(t.at.x, t.at.y, t.at.z), rgb(tones[0], 1.1)); cone.dispose();
    });
    return [leaves(P, needleMat), heart.mesh(barkMat)];
  }
  /* roots and boughs round a trunk; crooked twigs on a dead tree */
  function limbs(x, y, z, kind, hex, seed) {
    const r = rng(seed), P = new Pile(), col = rgb(hex, 1.5);
    const limb = (a, b, r0, r1) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 6); P.add(g, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), new V3(1, 1, 1)), col, [1, d.length()]); g.dispose(); };
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * .5, c = Math.cos(a), s = Math.sin(a), l = .38 + r() * .2; limb(new V3(x + c * .14, y + .3, z + s * .14), new V3(x + c * l, y - .06, z + s * l), .11, .04); }
    if (kind === 1) for (let i = 0; i < 5; i++) { const a = i * 1.3 + r() * .4; limb(new V3(x, y + 1.3 + r() * .4, z), new V3(x + Math.cos(a) * .75, y + 2.3 + r() * .4, z + Math.sin(a) * .75), .09, .03); }
    return P.mesh(barkMat);
  }
  function twigs(branches, hex, seed) {
    const r = rng(seed), P = new Pile(), col = rgb(hex, 1.5);
    const grow = (a, dir, L, w, deep) => {
      let p = a.clone(), d = dir.clone();
      for (let k = 0; k < 3; k++) {
        const q = p.clone().addScaledVector(d, L / 3), g = new THREE.CylinderGeometry(w * (1 - (k + 1) * .27), w * (1 - k * .27), L / 3 * 1.08, 5);
        P.add(g, new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(UP, d), new V3(1, 1, 1)), col, [1, .4]); g.dispose();
        if (deep && k) for (let i = 0; i < 2; i++) grow(q, d.clone().add(new V3(r() - .5, r() * .5, r() - .5).multiplyScalar(1.7)).normalize(), L * (.42 + r() * .2), w * .45, deep - 1);
        p = q; d = d.clone().add(new V3(r() - .5, r() * .5 - .1, r() - .5).multiplyScalar(.55)).normalize();
      }
    };
    for (const b of branches) grow(b.from, b.dir, b.len, .06, 2);
    return P.mesh(barkMat);
  }

  /* ---------- bushes, grass and reeds: shapes that are scattered in great numbers ---------- */
  function bushGeo(R = .32, seed = 6) {
    const r = rng(seed), P = new Pile();
    for (let i = 0; i < 20; i++) { const y = 1 - 1.7 * (i + .5) / 20, a = i * 2.4, s = Math.sqrt(Math.max(0, 1 - y * y)), out = new V3(Math.cos(a) * s, y, Math.sin(a) * s), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), out.clone().add(new V3(r() - .5, r() - .5, r() - .5)).normalize());
      const k = 1 + y * .55 + r() * .3, z = R * (.62 + r() * .2); P.card(out.clone().multiplyScalar(R * .72), turn(new V3(z, 0, 0), q), turn(new V3(0, z, 0), q), out, [k, k, k * .9]); }
    return P.geometry();
  }
  /* a tuft of grass: thin bent blades, dark at the root */
  function tuftGeo(blades, height, spread, seed = 2) {
    const r = rng(seed), P = new Pile();
    for (let i = 0; i < blades; i++) {
      const a = i * 2.4 + r(), c = Math.cos(a), s = Math.sin(a), d = r() * spread * .45, h = height * (.6 + r() * .5), w = .014 + r() * .009, b = spread * (.35 + r() * .6);
      const p = (t, g) => new V3(c * (d + b * t * t) - s * w * g * (1 - t), h * t, s * (d + b * t * t) + c * w * g * (1 - t)), n = new V3(c * .35, 1, s * .35).normalize(), k0 = [.42, .42, .4], k1 = [.8, .82, .74], k2 = [1.2, 1.18, .9], u = [0, 0];
      P.tri(p(0, -1), p(0, 1), p(.55, 1), n, n, n, u, u, u, k0, k0, k1); P.tri(p(0, -1), p(.55, 1), p(.55, -1), n, n, n, u, u, u, k0, k1, k1); P.tri(p(.55, -1), p(.55, 1), p(1, 0), n, n, n, u, u, u, k1, k1, k2);
    }
    return P.geometry();
  }
  function reedGeo() {
    const g = tuftGeo(6, .85, .16, 9), P = new Pile(); for (const k of ['p', 'n', 'u', 'c']) P[k] = Array.from(g.attributes[{ p: 'position', n: 'normal', u: 'uv', c: 'color' }[k]].array); g.dispose();
    for (const [x, z, h] of [[.03, .02, .8], [-.05, .04, .66]]) { const c = new THREE.CylinderGeometry(.022, .022, .16, 5), s = new THREE.CylinderGeometry(.007, .009, h, 3); P.add(s, mat4(x, h / 2, z), [.8, .75, .5]); P.add(c, mat4(x, h, z), [.62, .34, .2]); c.dispose(); s.dispose(); }
    return P.geometry();
  }
  /* a wild flower: a thin stem and six petals; the petals are white, so each flower can have its own colour */
  function flowerGeo() {
    const P = new Pile(), u = [0, 0], g = [.25, .4, .12], w = [1, 1, 1], y = [.95, .75, .3], up = UP;
    P.tri(new V3(-.008, 0, 0), new V3(.008, 0, 0), new V3(0, .19, .01), up, up, up, u, u, u, g, g, g);
    for (let i = 0; i < 6; i++) { const a = i * 1.0472, at = (t, d, h) => new V3(Math.cos(a + t) * d, h, Math.sin(a + t) * d + .01); P.tri(at(0, 0, .185), at(-.42, .042, .205), at(.42, .042, .205), up, up, up, u, u, u, y, w, w); }
    return P.geometry();
  }
  /* no blade of grass grows through the base of a model: tufts under one are folded away until it moves on (bushes keep some more room, so they do not hide it) */
  let meadow = [], trod = 0;
  function trample(models) {
    let sig = meadow.length; for (const m of models) sig = (sig * 31 + Math.round(m.x * 64) * 7 + Math.round(m.z * 64)) | 0;
    if (sig === trod) return; trod = sig;
    for (const f of meadow) {
      const a = f.im.instanceMatrix.array; let changed = false;
      for (let i = 0; i < f.im.count; i++) {
        const x = f.home[i * 16 + 12], z = f.home[i * 16 + 14]; let under = false;
        for (const m of models) { const dx = x - m.x, dz = z - m.z, r = m.r + f.room; if (dx * dx + dz * dz < r * r) { under = true; break; } }
        const y = under ? -9 : f.home[i * 16 + 13]; if (a[i * 16 + 13] !== y) { a[i * 16 + 13] = y; changed = true; }
      }
      if (changed) f.im.instanceMatrix.needsUpdate = true;
    }
  }
  const grassMats = {};
  function grassMat(hex) {   // grass bends in the wind, most at the tip
    if (grassMats[hex]) return grassMats[hex];
    const m = new THREE.MeshLambertMaterial({ color: hex, vertexColors: true, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => {
      sh.uniforms.windTime = time;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float windTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float swayT = windTime * 1.5 + instanceMatrix[3].x * .55 + instanceMatrix[3].z * .35;
          transformed.xz += vec2(.75, .45) * (sin(swayT) + .4 * sin(swayT * 2.7)) * position.y * position.y * .35;
        #endif`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    };
    return grassMats[hex] = m;
  }
  const bushMats = {};
  const bushMat = hex => bushMats[hex] || (bushMats[hex] = Object.assign(new THREE.MeshLambertMaterial({ map: leafTex, color: new THREE.Color(hex).multiplyScalar(2.3), vertexColors: true, alphaTest: .42, side: THREE.DoubleSide }), { onBeforeCompile: sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); } }));

  /* ---------- walls ---------- */
  /* each block that blocks sight becomes courses of stones of the same height and thickness.
     blocks: { x, y, z, w, h, d, ry, long } with y the middle; cap: the moss or snow on the top stones */
  function masonry(blocks, hex, cap, capK, course, seed) {
    const r = rng(seed), P = new Pile(), box = new THREE.BoxGeometry(1, 1, 1), base = rgb(hex, 1.12), top = rgb(cap, capK);
    for (const b of blocks) {
      const rows = Math.max(1, Math.round(b.h / course)), ch = b.h / rows, m0 = mat4(b.x, b.y, b.z, 0, b.ry, 0), len = b.long ? b.w : b.d, thick = b.long ? b.d : b.w;
      const put = (s, y, l, h, t, col, tilt) => P.add(box, m0.clone().multiply(b.long ? mat4(s, y, 0, 0, tilt, 0, l, h, t) : mat4(0, y, s, 0, tilt, 0, t, h, l)), col);
      put(0, -ch * .22, len * .92, b.h - ch * .46, thick * .82, rgb(hex, .5), 0);   // mortar
      for (let j = 0; j < rows; j++) {
        const y = -b.h / 2 + ch * (j + .5), last = j === rows - 1, cut = .3 + r() * .4, parts = (j + (b.i || 0)) % 2 || r() < .25 ? [[cut / 2 - .5, cut], [cut / 2, 1 - cut]] : [[0, 1]];
        for (const [s, l] of parts) {
          const v = .72 + r() * .42, warm = (r() - .5) * .12, col = [base[0] * v * (1 + warm), base[1] * v, base[2] * v * (1 - warm)], mossy = last && r() < .75, foot = j === 0 ? .8 : 1;
          put(s * len, y + (last ? -r() * ch * .18 : 0), len * l * (.965 + r() * .03), ch * (.95 + r() * .04), thick * (.96 + r() * .05), (p, n) => { const c = [col[0] * foot, col[1] * foot, col[2] * foot]; return n.y > .7 && mossy ? mix(c, top, .75) : c; }, (r() - .5) * .05);
        }
      }
    }
    box.dispose(); return P.mesh(blockMat);
  }
  /* a barricade: logs laid on each other between crossed stakes with sharpened ends */
  function barricade(runs, seed) {
    const r = rng(seed), P = new Pile(), wood = [0x7d6248, 0x6d5239, 0x8a7156, 0x5f4a36];
    const log = (a, b, w, col) => { const d = b.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(w * .92, w, L, 9), q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
      P.add(g, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, new V3(1, 1, 1)), (p, n) => Math.abs(n.dot(d)) > .8 ? rgb(0xb59468, 1.25) : rgb(col, 1.35), [1, L * .8]); g.dispose(); };
    for (const { x0, z0, x1, z1, h, y } of runs) {
      const long = x1 - x0 > z1 - z0, a0 = long ? x0 : z0, a1 = long ? x1 : z1, mid = long ? (z0 + z1) / 2 : (x0 + x1) / 2, at = (s, up, side) => { const X = long ? s : mid + side, Z = long ? mid + side : s; return new V3(X, y(X, Z) + up, Z); };
      const rows = 3, w = h / (rows * 2) * 1.04;
      for (let j = 0; j < rows; j++) for (const side of [-.1, .1]) { let s = a0 - .04; while (s < a1 - .05) { let e = Math.min(a1 + .04, s + 1.5 + r() * 1.1); if (a1 - e < .5) e = a1 + .04; const up = w + j * w * 1.95 + (r() - .5) * .03; log(at(s, up, side + (r() - .5) * .04), at(e, up + (r() - .5) * .04, side + (r() - .5) * .04), w * (.92 + r() * .12), wood[r() * 4 | 0]); s = e - .02; } }
      const n = Math.max(2, Math.round((a1 - a0) / .55));
      for (let i = 0; i <= n; i++) for (const g of [-1, 1]) {
        const s = a0 + .08 + (a1 - a0 - .16) * i / n + (r() - .5) * .1, p = at(s, -.05, g * .3), q = at(s + (r() - .5) * .14, h * (1.12 + r() * .16), -g * .1), d = q.clone().sub(p).normalize(); log(p, q, .05, wood[(i + (g > 0)) % 4]);
        const tip = new THREE.ConeGeometry(.047, .17, 7); P.add(tip, new THREE.Matrix4().compose(q.clone().addScaledVector(d, .08), new THREE.Quaternion().setFromUnitVectors(UP, d), new V3(1, 1, 1)), rgb(0xb59468, 1.3)); tip.dispose();
      }
    }
    return P.mesh(barkMat);
  }

  /* ---------- rocks ---------- */
  /* rocks: { x, y, z, r, tall, ry }. Each is a ball with flat faces cut from it, kept within the outline of the shape that blocks sight */
  function rocks(list, mat, cap, capK, seed) {
    const rnd = rng(seed), P = new Pile(), ball = new THREE.IcosahedronGeometry(1, 9), B = ball.attributes.position, topCol = rgb(cap, capK), v = new V3(), w1 = new V3(), w2 = new V3();
    for (const k of list) {
      const cuts = Array.from({ length: 24 }, () => ({ n: new V3(rnd() - .5, (rnd() - .4) * .9, rnd() - .5).normalize(), d: .83 + rnd() * .13 })), ph = rnd() * 50;
      const wob = d => Math.sin(d.x * 5.1 + ph) * Math.sin(d.y * 6.3 + ph * 1.7) * Math.sin(d.z * 5.7 - ph), fine = d => Math.sin(d.x * 17 + ph) * Math.sin(d.y * 21 + ph) * Math.sin(d.z * 19 + ph);
      const far = d => { let q = 1.0; for (const c of cuts) { const t = d.dot(c.n); if (t > .2) q = Math.min(q, c.d / t); } return q + wob(d) * .02 + fine(d) * .018; };
      const spot = d => { const q = far(d) * k.r; return new V3(d.x * q, d.y * q * k.tall, d.z * q); }, c = Math.cos(k.ry), s = Math.sin(k.ry), done = new Map();
      const corner = i => { v.fromBufferAttribute(B, i).normalize(); const key = v.x.toFixed(4) + v.y.toFixed(4) + v.z.toFixed(4); if (done.has(key)) return done.get(key);
        const d = v.clone(); w1.set(-d.z, 0, d.x); if (w1.lengthSq() < .01) w1.set(1, 0, 0); w1.normalize(); w2.crossVectors(d, w1);
        const p = spot(d), e = .035, n = spot(w1.clone().multiplyScalar(e).add(d).normalize()).sub(p).cross(spot(w2.clone().multiplyScalar(e).add(d).normalize()).sub(p)).normalize(); if (n.dot(d) < 0) n.negate();
        const wear = .95 + (far(d) - .88) * 1.1 + fine(d) * .04, low = Math.min(1, .62 + Math.max(0, d.y + .55) * .7), lay = Math.max(0, Math.min(1, (n.y - (capK > 3 ? .42 : .7) + wob(d) * .3 + fine(d) * .04) * 3.5));
        const col = mix([wear * low, wear * low, wear * low], topCol, lay * (capK > 3 ? 1 : .6)), out = { p, n, col }; if (capK > 3 && lay) p.y += lay * .05 * k.r;
        done.set(key, out); return out; };
      const place = o => new V3(k.x + o.p.x * c + o.p.z * s, k.y + o.p.y, k.z - o.p.x * s + o.p.z * c), spin = o => new V3(o.n.x * c + o.n.z * s, o.n.y, -o.n.x * s + o.n.z * c);
      for (let i = 0; i < B.count; i += 3) {
        const t = [corner(i), corner(i + 1), corner(i + 2)], m = w1.copy(t[0].n).add(t[1].n).add(t[2].n), ax = Math.abs(m.x), ay = Math.abs(m.y), az = Math.abs(m.z);
        const uv = o => ay > ax && ay > az ? [o.p.x * .42, o.p.z * .42] : ax > az ? [o.p.z * .55, o.p.y * .55] : [o.p.x * .55, o.p.y * .55], g = t.map(o => [place(o), spin(o), uv(o)]);
        P.tri(g[0][0], g[1][0], g[2][0], g[0][1], g[1][1], g[2][1], g[0][2], g[1][2], g[2][2], t[0].col, t[1].col, t[2].col);
      }
    }
    ball.dispose(); return P.mesh(mat);
  }

  /* ---------- water ---------- */
  /* one skin for all pools of a map, cut from the grid of the ground: the picture holds the depth, so the banks are soft and
     pools that overlap flow into one; ripples and the light of the sky come from the shader */
  function water(pools, hexOf, groundAt, HALF) {
    const N = 1024, u = N / (HALF * 2), px = v => (v + HALF) * u;
    const depth = texture(N, N, x => {
      x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'lighten';
      for (const a of pools) { const g = x.createRadialGradient(px(a.x), px(a.z), 0, px(a.x), px(a.z), a.r * u); g.addColorStop(0, '#fff'); g.addColorStop(.45, '#ccc'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(px(a.x) - a.r * u, px(a.z) - a.r * u, a.r * 2 * u, a.r * 2 * u); }
    });
    depth.encoding = THREE.LinearEncoding;
    const P = [], U = [], C = [], step = .5, col = new THREE.Color();
    for (let x = -HALF; x < HALF; x += step) for (let z = -HALF; z < HALF; z += step) {
      const a = pools.filter(a => Math.hypot(x + step / 2 - a.x, z + step / 2 - a.z) < a.r + step * .8).sort((p, q) => q.r - p.r)[0]; if (!a) continue;
      col.set(hexOf(a)); const v = (i, j) => { const X = x + i * step, Z = z + j * step; P.push(X, groundAt(X, Z) + .03, Z); U.push((X + HALF) / (HALF * 2), 1 - (Z + HALF) / (HALF * 2)); C.push(col.r, col.g, col.b); };
      v(0, 0); v(0, 1); v(1, 1); v(0, 0); v(1, 1); v(1, 0);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2, metalness: 0, transparent: true, depthWrite: false, envMap: window.WT_ENVMAP && window.WT_ENVMAP(), envMapIntensity: .75 });
    m.onBeforeCompile = sh => {
      sh.uniforms.windTime = time; sh.uniforms.depthMap = { value: depth };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPool; varying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPool = uv; vAt = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPool; varying vec3 vAt; uniform float windTime; uniform sampler2D depthMap; float poolDepth;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          poolDepth = texture2D(depthMap, vPool).r;
          float shore = poolDepth + .05 * sin(vAt.x * 5. + vAt.z * 2.) * sin(vAt.z * 6. - vAt.x);
          diffuseColor.rgb *= mix(1.25, .6, smoothstep(.05, .8, poolDepth));
          diffuseColor.a = smoothstep(.1, .2, shore) * mix(.55, .93, smoothstep(.1, .7, poolDepth));
          float foam = smoothstep(.1, .15, shore) * (1. - smoothstep(.16, .26, shore)); diffuseColor.rgb += foam * .1;`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= .22;   // a glint, not a white sheet')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec2 q = vAt.xz; float t = windTime;
            vec2 rp = vec2(cos(q.x * 6.1 + q.y * 2.3 + t * 1.1) + .7 * cos(q.x * 11.3 - q.y * 7.9 - t * 1.7) + .5 * cos(q.x * 3.1 + q.y * 17. + t * 2.1),
                           cos(q.y * 5.7 - q.x * 2.9 - t * .9) + .7 * cos(q.y * 12.1 + q.x * 6.7 + t * 1.5) + .5 * cos(q.x * 16. - q.y * 4.1 - t * 1.9));
            normal = normalize(normal + (viewMatrix * vec4(rp.x, 0., rp.y, 0.)).xyz * .055); }`);
    };
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = 1; mesh.userData.ownMat = true; m.addEventListener('dispose', () => depth.dispose()); return mesh;
  }

  /* ---------- the land and the sky round the table ---------- */
  /* per map: the sky from high to low, the haze on the horizon, the hills from far to near, and what stands on the nearest */
  const LANDS = {
    grass: { sky: ['#34465c', '#66798a', '#c3a983', '#dcc096'], cloud: '232,212,180', haze: '#96876a', hills: ['#8d8f8c', '#6d7566', '#4c573c'], high: 1, wood: '#333d28' },
    city: { sky: ['#3c4148', '#6c6e6e', '#a89c88', '#c2b296'], cloud: '214,204,186', haze: '#857a66', hills: ['#88847a', '#6b675b', '#4b483c'], high: 1.25, wood: '#38382a' },
    snow: { sky: ['#2b3b50', '#566b82', '#97a6b5', '#c0c8ce'], cloud: '222,230,238', haze: '#8b97a3', hills: ['#8694a3', '#667586', '#475464'], high: 2.1, wood: '#2c3a40', caps: '#dfe7ee' },
    mud: { sky: ['#20261f', '#3b4335', '#6a6c50', '#85805e'], cloud: '120,122,92', haze: '#4d4e3a', hills: ['#5c604a', '#474b38', '#313527'], high: .7, wood: '#23271c' }
  };
  const LOW = 25, HIGH = 65;   // the picture covers this many degrees under and above the horizon
  const lands = {}, DEEP = '#1a1310';   // looking down past the table it gets dark
  function landTex(cover) {
    const key = LANDS[cover] ? cover : 'grass', L = LANDS[key];
    if (lands.key === key) return lands.tex; if (lands.tex) lands.tex.dispose();
    const small = window.WT_RENDERER && WT_RENDERER.capabilities.maxTextureSize < 4096;
    const tex = texture(small ? 2048 : 4096, small ? 512 : 1024, (x, w, h) => {
      const r = rng(31), deg = h / (LOW + HIGH), y0 = HIGH * deg, g = x.createLinearGradient(0, 0, 0, y0);
      L.sky.forEach((c, i) => g.addColorStop([0, .55, .88, 1][i], c)); x.fillStyle = g; x.fillRect(0, 0, w, y0 + 1);
      // everything is painted twice near the edge, so the picture closes round the table without a seam
      const round = (cx, rad, f) => { for (const o of [0, -w, w]) if (cx + o + rad > 0 && cx + o - rad < w) f(cx + o); };
      for (let i = 0; i < 90; i++) {   // banks of cloud, flatter towards the horizon
        const el = 4 + r() * r() * 52, cy = y0 - el * deg, big = (70 + r() * 190) * w / 4096 * (1 + el / 40), cx = r() * w;
        for (let j = 0; j < 9; j++) { const a = cx + (r() - .5) * big * 2.4, b = cy + (r() - .5) * big * .22, R = big * (.3 + r() * .5); round(a, R, X => { x.save(); x.translate(X, b); x.scale(1, .24 + el / 200); const q = x.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0, `rgba(${L.cloud},.13)`); q.addColorStop(1, `rgba(${L.cloud},0)`); x.fillStyle = q; x.fillRect(-R, -R, R * 2, R * 2); x.restore(); }); }
      }
      // ridges: sums of waves that fit a whole number of times round the table
      L.hills.forEach((col, k) => {
        const waves = Array.from({ length: 30 }, (_, i) => { const f = Math.round((5 + k * 2) * Math.pow(1.17, i)); return [f, Math.pow(f, -.95) * (.6 + r() * .8), r() * 6.28]; });
        const base = [2.6, 1.5, .4][k] * L.high, amp = [13, 9, 6][k] * L.high, line = [];
        for (let i = 0; i <= w; i += 2) { let s = 0; for (const [f, a, p] of waves) { const v = Math.sin(i / w * 6.28318 * f + p); s += a * (k < 2 ? 1 - 2 * Math.abs(v) : v); } line.push(y0 - Math.max(.2, base + s * amp * .55) * deg); }
        const lo = Math.min(...line), q = x.createLinearGradient(0, lo, 0, y0); q.addColorStop(0, col); q.addColorStop(1, L.haze);
        x.fillStyle = q; x.beginPath(); x.moveTo(0, y0 + 2); line.forEach((v, i) => x.lineTo(i * 2, v)); x.lineTo(w, y0 + 2); x.fill();
        // the side away from the sun is darker, and on a snowy map the high parts are white
        if (k < 2) for (let i = 0; i < line.length; i++) {
          const at = j => line[(j + line.length) % line.length], rise = Math.max(-1, Math.min(1, (at(i + 5) - at(i - 5)) / 9)), H = y0 - line[i], fade = x.createLinearGradient(0, line[i], 0, line[i] + H * .75);
          fade.addColorStop(0, rise > 0 ? `rgba(255,240,215,${rise * .16})` : `rgba(10,14,24,${-rise * .28})`); fade.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = fade; x.fillRect(i * 2, line[i], 2, H * .75);
          if (!L.caps || H < 4.5 * deg) continue;
          const deep = (H - 4.5 * deg) * (.55 + .16 * Math.sin(i * .11) + .1 * Math.sin(i * .29 + 1)), white = x.createLinearGradient(0, line[i], 0, line[i] + deep); white.addColorStop(0, L.caps); white.addColorStop(.7, L.caps); white.addColorStop(1, 'rgba(223,231,238,0)');
          x.globalAlpha = (.62 + .3 * rise) * (1 - k * .3); x.fillStyle = white; x.fillRect(i * 2, line[i], 2, deep); x.globalAlpha = 1;
        }
        if (k === 2) for (let i = 0; i < 1500; i++) {   // woods on the nearest hills
          const n = r() * line.length | 0; if (Math.sin(n * .013) + Math.sin(n * .031 + 2) < .2) continue; const s = (3 + r() * 7) * h / 1024, X = n * 2, Y = line[Math.min(n, line.length - 1)] + 3 + r() * r() * 1.1 * deg;
          x.fillStyle = L.wood; x.globalAlpha = .75; x.beginPath(); x.moveTo(X - s * .4, Y); x.lineTo(X, Y - s * (1.4 + r() * .7)); x.lineTo(X + s * .4, Y); x.fill(); x.globalAlpha = 1;
        }
      });
      const f = x.createLinearGradient(0, y0 - 1.2 * deg, 0, y0 + 1.5 * deg), hz = [1, 3, 5].map(i => parseInt(L.haze.slice(i, i + 2), 16)).join();
      f.addColorStop(0, `rgba(${hz},0)`); f.addColorStop(1, `rgba(${hz},1)`); x.fillStyle = f; x.fillRect(0, y0 - 1.2 * deg, w, h);
      const deep = x.createLinearGradient(0, y0, 0, y0 + LOW * deg); deep.addColorStop(0, L.haze); deep.addColorStop(.08, L.haze); deep.addColorStop(1, DEEP); x.fillStyle = deep; x.fillRect(0, y0 + 1.5 * deg, w, h);
      for (let i = 0; i < 170; i++) {   // fields and thickets in the plain below the hills
        const el = .3 + r() * r() * 8, cx = r() * w, R = (60 + r() * 160) * w / 4096 * (.5 + el * .2), c = r() < .6 ? L.wood : L.hills[0];
        round(cx, R, X => { x.save(); x.translate(X, y0 + el * deg); x.scale(1, .07 + el * .006); const q = x.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0, c); q.addColorStop(1, c + '00'); x.globalAlpha = .3; x.fillStyle = q; x.fillRect(-R, -R, R * 2, R * 2); x.restore(); });
      }
    });
    tex.wrapS = THREE.RepeatWrapping; lands.key = key; lands.tex = tex; return tex;
  }
  const haze = { value: new THREE.Color() };   // as shown on the screen, not linear
  const dusk = { value: new THREE.Color(1, 1, 1) };   // how much of that light is left at night, by colour
  /* a dome that always has the camera in its middle. It is drawn last, at the very back of the depth range, so only the part
     that nothing stands in front of costs any time, and the far plane never cuts it off */
  function dome() {
    const g = new THREE.SphereGeometry(100, 48, 48), p = g.attributes.position, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) u.setY(i, (THREE.MathUtils.radToDeg(Math.asin(p.getY(i) / 100)) + LOW) / (LOW + HIGH));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false }));
    m.material.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z = gl_Position.w * .999999;'); };
    m.renderOrder = 1000; m.frustumCulled = false; m.name = 'land';
    m.onBeforeRender = (r, s, cam) => { m.matrixWorld.makeTranslation(cam.matrixWorld.elements[12], cam.matrixWorld.elements[13], cam.matrixWorld.elements[14]); };
    return m;
  }
  /* the wooden table fades into the haze of the land, in the same colours as the picture of the land has at that height, so it has no hard edge */
  function melt(mat) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.haze = haze; sh.uniforms.dusk = dusk;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWood; varying vec3 vFrom;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWood = position.xz; vFrom = (modelMatrix * vec4(position, 1.)).xyz - cameraPosition;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWood; varying vec3 vFrom; uniform vec3 haze, dusk;')
        .replace('#include <encodings_fragment>', `#include <encodings_fragment>\nfloat under = -normalize(vFrom).y * ${(57.3 / LOW).toFixed(3)}; vec3 far = mix(haze, vec3(.102, .0745, .0627), clamp((under - .08) / .92, 0., 1.)) * dusk;\ngl_FragColor.rgb = mix(gl_FragColor.rgb, far, smoothstep(29., 53., length(vWood * vec2(.8, 1.))));`).replace('#include <fog_fragment>', '');
    };
    return mat;
  }
  /* snow that drifts down over the table */
  function snowfall(n, HALF) {
    const r = rng(77), p = []; for (let i = 0; i < n; i++) p.push((r() * 2 - 1) * HALF, r() * 16, (r() * 2 - 1) * HALF);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.boundingSphere = new THREE.Sphere(new V3(0, 8, 0), HALF * 1.6);
    const m = new THREE.PointsMaterial({ color: 0xffffff, size: .1, transparent: true, opacity: .8, depthWrite: false, map: texture(32, 32, (x, w) => { const q = x.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, w, w); }) });
    m.onBeforeCompile = sh => { sh.uniforms.windTime = time; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float windTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat own = fract(position.x * 7.13 + position.z * 3.7); transformed.y = mod(position.y - windTime * (.5 + own * .5), 16.); transformed.x += sin(windTime * .6 + own * 40.) * .5; transformed.z += cos(windTime * .5 + own * 60.) * .4;'); };
    const o = new THREE.Points(g, m); o.userData.ownMat = true; m.addEventListener('dispose', () => m.map.dispose()); return o;
  }

  window.SCENERY = {
    crown, pine, limbs, twigs, bushGeo, tuftGeo, reedGeo, grassMat, bushMat, masonry, barricade, rocks, water, flowerGeo, trample, barkTex, dome, melt, snowfall, barkMat,
    land(mesh, cover) { mesh.material.map = landTex(cover); mesh.material.needsUpdate = true; const c = (LANDS[cover] || LANDS.grass).haze; haze.value.setRGB(...[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)); return c; },
    /* the sky and the hills by night: r, g and b say how much of their light is left (1, 1, 1 by day) */
    night(mesh, r, g, b) { mesh.material.color.setRGB(r, g, b); dusk.value.setRGB(...[r, g, b].map(v => Math.pow(v, 1 / 2.2))); },
    grows(im, room = .06) { meadow.push({ im, room, home: im.instanceMatrix.array.slice() }); return im; }, mown() { meadow = []; },
    tick(now) { if (!still) time.value = now / 1000 % 3600; }
  };
})();
