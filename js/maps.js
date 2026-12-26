/* War Table – the battlefields. Each map is plain data that js/game.js turns into the 3D table and the rules terrain.
   The board is 48″ × 48″, x from -24 (left) to 24 (right), z from -24 (Evil's edge) to 24 (Good's edge).
   Every map is the same when turned half a circle round the centre, so neither army gets the better side,
   and the centre (0, 0) is always open ground: Domination puts an objective there.

   hills:    { x, z, r, h }            a smooth rise; blocks sight when the ground is between two models
   walls:    [x0, z0, x1, z1, h]       ruined walls: impassable, block sight
   lowWalls: [x0, z0, x1, z1, h]       low walls: small models make a Jump Test, block sight only partly;
                                       a sixth element 'hedge' or 'barricade' changes the look. At .8″ high men must
                                       jump them too, and can defend them as a Barrier
   ledges:   [x0, z0, x1, z1, h]       flat-topped rocks and platforms with sheer sides: a Jump Test up to the model's
                                       height, a Climb Test above it; whoever stands at the edge defends it
   doors:    [x0, z0, x1, z1]          the gaps in the walls that a single model can hold as a Doorway
   areas:    { x, z, r, kind }         Difficult Terrain (every inch costs two): wood, marsh, water, rubble
                                       (Woodland Creatures ignore woods only)
   trees:    [x, z, look]              trunk blocks movement, crown blocks sight; look 0 pine, 1 broadleaf, 2 dead, 3 snowy pine
   rocks:    [x, z, r, tall]           boulders and crags: impassable, block sight; tall stretches it upwards (default .72)
   theme:    colours and dressing only, no rules; cover ('grass', 'city', 'snow', 'mud') picks the
                                       material of the ground, tuftN and tuft the number and colour of the grass tufts */
(() => {
  // a small seeded random, so a map always comes out the same
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // the same pieces turned half a circle round the centre
  const turnWall = ([x0, z0, x1, z1, ...r]) => [-x1, -z1, -x0, -z0, ...r];
  const both = (list, turn) => list.concat(list.map(turn));
  const wallsBoth = list => both(list, turnWall);
  const ptsBoth = list => both(list, ([x, z, ...r]) => [-x, -z, ...r]);
  const objBoth = list => both(list, o => Object.assign({}, o, { x: -o.x, z: -o.z }));
  // trees scattered through a wood, never closer than 1.6″ to each other
  function grove(a, n, looks, seed) {
    const r = rng(seed), out = [];
    for (let t = 0; t < 400 && out.length < n; t++) {
      const ang = r() * 6.283, d = a.r * .82 * Math.sqrt(r()), x = a.x + Math.cos(ang) * d, z = a.z + Math.sin(ang) * d;
      if (out.every(([tx, tz]) => Math.hypot(tx - x, tz - z) >= 1.6)) out.push([+x.toFixed(2), +z.toFixed(2), looks[out.length % looks.length]]);
    }
    return out;
  }
  // a roofless building: four walls .4″ thick with doorways (gaps 1.8″ wide) in the sides named in doors (n, s, e, w)
  function shell(cx, cz, w, d, h, doors = '', gaps = []) {
    const t = .4, g = .9, out = [], x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    const side = (a0, a1, fixed, horiz, door, hh) => {
      const parts = door ? [[a0, (a0 + a1) / 2 - g], [(a0 + a1) / 2 + g, a1]] : [[a0, a1]];
      if (door) { const c = (a0 + a1) / 2; gaps.push(horiz ? [c - g, fixed - t / 2, c + g, fixed + t / 2] : [fixed - t / 2, c - g, fixed + t / 2, c + g]); }
      for (const [p, q] of parts) out.push(horiz ? [p, fixed - t / 2, q, fixed + t / 2, hh] : [fixed - t / 2, p, fixed + t / 2, q, hh]);
    };
    side(x0, x1, z0, 1, doors.includes('n'), h); side(x0, x1, z1, 1, doors.includes('s'), h * .8);
    side(z0 + t / 2, z1 - t / 2, x0, 0, doors.includes('w'), h * .9); side(z0 + t / 2, z1 - t / 2, x1, 0, doors.includes('e'), h * .7);
    return out;
  }

  const MAPS = {};

  /* ---------- 1. The Watchtower Ruins (the original table) ---------- */
  MAPS.classic = {
    name: 'The Watchtower Ruins',
    about: 'Rolling grassland round a broken watchtower, two low hills, a small wood and a few field walls.',
    hills: [{ x: -13, z: 4, r: 6.5, h: 2.2 }, { x: 14, z: -5, r: 6, h: 1.6 }],
    walls: [[-4, -3.2, -.8, -2.8, 2.6], [1.2, -3.2, 4, -2.8, 1.8], [-4, 2.8, -1.5, 3.2, 1.4], [.5, 2.8, 4, 3.2, 2.4],
      [-4.2, -3.2, -3.8, .5, 2.2], [-4.2, 2.5, -3.8, 3.2, 1.2], [3.8, -3.2, 4.2, 3.2, 2]],
    lowWalls: [[6, 5.6, 15, 6, .55], [-16, -3.2, -9, -2.8, .55], [5, -9.5, 9, -9.1, .8, 'barricade'], [-9, 9.1, -5, 9.5, .8, 'barricade']],
    doors: [[-.8, -3.2, 1.2, -2.8], [-1.5, 2.8, .5, 3.2], [-4.2, .5, -3.8, 2.5]],
    areas: [{ x: -15.5, z: -12.5, r: 5.2, kind: 'wood' }],
    trees: [[-17, -13, 0], [-15.3, -10.4, 1], [-13.4, -13.6, 0], [-18.4, -9.8, 1], [-14.8, -16, 0], [-11.8, -11, 1], [-16.8, -15.8, 1], [-12.8, -9, 0]],
    rocks: [[11, 13.5, 1.1], [-9, -6.5, 1.3], [8, -14.5, .9], [19, 2, 1]],
    theme: {
      cover: 'grass', tuftN: 3200, tuft: 0x6a8a38, ground: '#56693a', blob: [[70, 90, 40], [40, 40, 20], .25], blade: [[.62, 1, .38], 80, 70, .55], flowers: ['#e8dd8c', '#f1efe6', '#c9a0d6', '#e3b45a'],
      paths: [{ pts: [[2, 24], [9, 12], [-2, 6], [-.5, 3]], col: 'rgba(120,96,62,.55)', w: 1.6 }, { pts: [[-.5, -3], [-3, -9], [6, -14], [3, -24]], col: 'rgba(120,96,62,.55)', w: 1.6 }],
      patches: [{ x: 0, z: 0, r: 8, col: '138,118,84', a: .85 }],
      debris: [{ x: 0, z: 0, rx: [3, 5.4], rz: [2.4, 4.4], n: 30 }],
      bare: [{ x: 0, z: 0, rx: 7, rz: 6 }],
      grass: 0x4d6a2e, grassN: 1600, bush: 0x3f5a2c, moss: 0x55703c, stone: 0xffffff,
      leaves: [[0x2c4a2a, 0x33532f, 0x2a4226], [0x3c5a2a, 0x4a6a32, 0x35502a]], trunk: 0x4b3424,
      light: { hemi: [0xeae4d2, 0x3a2c20, .55], sun: [0xffe2b5, 1.8], fog: [0x140d08, 90, 180] }
    }
  };

  /* ---------- 2. Eaves of the Old Forest ---------- */
  {
    const half = [{ x: -13, z: -9.5, r: 5.6, kind: 'wood' }, { x: -3.5, z: -17, r: 3.6, kind: 'wood' }, { x: 19, z: -15, r: 3.4, kind: 'wood' }], woods = objBoth(half);
    // a brook winds across the middle; fords at the centre and 15″ to either side
    const brook = [];
    for (let k = -21; k <= 21; k++) {
      const x = k * 1.1;
      if (Math.abs(x) < 2.2 || Math.abs(Math.abs(x) - 15) < 1.8) continue;
      brook.push({ x: +x.toFixed(2), z: +(2.6 * Math.sin(x / 5)).toFixed(2), r: 1.05, kind: 'water' });
    }
    const trees = ptsBoth([].concat(...half.map((a, i) => grove(a, Math.round(a.r * 1.7), i % 2 ? [1, 0, 1] : [0, 1, 1], 11 + i)), [[8, -3.5, 1], [-20, 4.5, 0], [11, 15, 1]]));
    MAPS.forest = {
      name: 'Eaves of the Old Forest',
      about: 'Deep woods crowd both flanks and a brook winds across the middle, with three fords. Woods and water are Difficult Terrain; Elves and other Woodland Creatures walk the woods freely.',
      hills: [{ x: -7, z: 9, r: 4.5, h: 1.3 }, { x: 7, z: -9, r: 4.5, h: 1.3 }],
      walls: [],
      lowWalls: wallsBoth([[13.6, 4.2, 16.4, 4.6, .5], [-16, 1.3, -12, 1.7, .8, 'hedge']]),
      areas: woods.concat(brook),
      trees,
      rocks: ptsBoth([[5.5, 4.5, .8], [-21, -2, 1.1], [16, -6, .7]]),
      theme: {
        cover: 'grass', tuftN: 3400, tuft: 0x5f8a34, ground: '#4c6a31', blob: [[50, 85, 30], [40, 45, 20], .28], blade: [[.55, 1, .32], 80, 75, .6], flowers: ['#f4f1e4', '#e8dd8c', '#9fb7e8', '#f0c4d8'],
        paths: [{ pts: [[1, 24], [6, 14], [-2, 8], [0, 1]], col: 'rgba(118,96,60,.5)', w: 1.3 }, { pts: [[0, -1], [2, -8], [-6, -14], [-1, -24]], col: 'rgba(118,96,60,.5)', w: 1.3 }],
        patches: [], debris: [], bare: [],
        grass: 0x46682a, grassN: 2000, bush: 0x355a26, moss: 0x55703c, stone: 0xb8c4a8, reeds: 0x6b8a3a,
        leaves: [[0x24442a, 0x2c4d2c, 0x223b22], [0x355a26, 0x416a2c, 0x2f4f24]], trunk: 0x45301f,
        water: 0x2c5a6e,
        light: { hemi: [0xe6ecd6, 0x2c3420, .6], sun: [0xfff0c8, 1.7], fog: [0x0f120b, 90, 180] }
      }
    };
  }

  /* ---------- 3. The Ruined City ---------- */
  {
    const gaps = [], walls = wallsBoth([
      ...shell(-9.5, -5, 7, 5, 2.8, 'se', gaps),        // a great hall west of the square
      ...shell(10, -14, 6, 4.4, 2.2, 'sw', gaps),        // a house in the north-east
      ...shell(-15, -16.5, 4.5, 4, 2, 'e', gaps),        // a tower stump by Evil's edge
      [17.5, -7, 17.9, -1.5, 3.2],                 // a lone gable end
      [2.5, -9.4, 6.5, -9, 1.6]                    // a fallen arcade
    ]);
    const lowWalls = wallsBoth([[-4.5, -11.2, -.5, -10.8, .5], [12.5, -2.2, 15.5, -1.8, .5], [-22, -9.2, -18.5, -8.8, .5], [-14, 4.8, -10, 5.2, .8, 'barricade']]);
    MAPS.ruins = {
      name: 'The Ruined City',
      about: 'Roofless halls and broken towers round an open square. The walls block sight and movement, the rubble heaps are Difficult Terrain, the low walls and barricades need a Jump Test, and the two raised platforms and the doorways can be defended.',
      hills: [],
      walls, lowWalls, doors: wallsBoth(gaps),
      ledges: wallsBoth([[5, -2.5, 10, 1, 1.2]]),   // two raised platforms beside the square
      areas: objBoth([{ x: -4.5, z: -6.2, r: 2, kind: 'rubble' }, { x: 13.5, z: -9.5, r: 2.2, kind: 'rubble' }, { x: -15.5, z: 1.5, r: 2.4, kind: 'rubble' }, { x: 5, z: -18.5, r: 1.8, kind: 'rubble' }]),
      trees: ptsBoth([[-9.5, -5, 1], [20, -18, 1]]),
      rocks: ptsBoth([[6.5, -4.5, .7], [-20, -2.5, .8], [1.5, -14.5, .6]]),
      theme: {
        cover: 'city', tuftN: 900, tuft: 0x6f7a44, ground: '#6e6a5c', blob: [[95, 90, 78], [30, 28, 24], .3], blade: [[.7, .9, .5], 70, 60, .35], bladeN: 9000, flowers: ['#d8d0b0', '#c9a0d6'], flowerN: 200,
        paths: [{ pts: [[0, 24], [0, 12], [0, 6], [0, 0]], col: 'rgba(150,142,124,.75)', w: 3.4 }, { pts: [[0, 0], [0, -6], [0, -12], [0, -24]], col: 'rgba(150,142,124,.75)', w: 3.4 },
          { pts: [[-24, 1], [-12, 1], [-6, 0], [0, 0]], col: 'rgba(150,142,124,.6)', w: 2.6 }, { pts: [[0, 0], [6, 0], [12, -1], [24, -1]], col: 'rgba(150,142,124,.6)', w: 2.6 }],
        patches: [{ x: 0, z: 0, r: 5, col: '160,152,132', a: .9 }],
        paving: [{ x: 0, z: 0, r: 4.6 }, { x: 0, z: 14, r: 1.6, len: 20, dir: 'z' }, { x: 0, z: -14, r: 1.6, len: 20, dir: 'z' }],
        debris: objBoth([{ x: -9.5, z: -5, rx: [1, 4.5], rz: [1, 3.5], n: 26 }, { x: 10, z: -14, rx: [1, 4], rz: [1, 3.2], n: 18 }]),
        bare: [{ x: 0, z: 0, rx: 5, rz: 5 }],
        grass: 0x5f6a3e, grassN: 700, bush: 0x4a5634, moss: 0x5d6b40, stone: 0xd8d2c4, ledgeTop: 0x9c9684,
        leaves: [[0x3a4a2c, 0x42522e, 0x34422a], [0x4a5a30, 0x56663a, 0x44522c]], trunk: 0x43362a,
        rubble: 0x8a8476,
        light: { hemi: [0xe2e0d8, 0x3a342c, .6], sun: [0xfff0dc, 1.75], fog: [0x120f0c, 90, 180] }
      }
    };
  }

  /* ---------- 4. The High Pass ---------- */
  {
    const crags = ptsBoth([[-21.5, -9, 2.6, 1.2], [-21, 2, 3, 1.4], [-20.5, 13, 2.4, 1.1], [-17, 7.5, 1.6, 1], [-17.5, -15.5, 1.8, .9],
      [-8.5, -11.5, 1.5, .95], [-4, 6.5, 1.1, .85], [12, -19.5, 1.4, .9]]);
    MAPS.pass = {
      name: 'The High Pass',
      about: 'A snowbound road between towering crags. The cliffs on both flanks cannot be crossed and hide whole warbands; the scree slopes are Difficult Terrain, and the two rock shelves by the road can be climbed.',
      hills: [{ x: -23, z: 0, r: 9, h: 3.4 }, { x: 23, z: 0, r: 9, h: 3.4 }, { x: -10, z: -12, r: 4.5, h: 1.3 }, { x: 10, z: 12, r: 4.5, h: 1.3 }, { x: -9, z: 14, r: 3.5, h: .9 }, { x: 9, z: -14, r: 3.5, h: .9 }],
      walls: [],
      lowWalls: wallsBoth([[-2.5, -6.2, 2, -5.8, .5], [-14.2, 15.5, -13.8, 19, .5], [-15, 1.8, -11, 2.2, .8, 'barricade']]),
      ledges: wallsBoth([[-10, -6.5, -5, -2.5, 1.9]]),   // rock shelves: men have to climb them
      areas: objBoth([{ x: -12.5, z: -3, r: 2.6, kind: 'rubble' }, { x: -14.5, z: 9.5, r: 2.2, kind: 'rubble' }, { x: 5, z: -19.5, r: 2, kind: 'rubble' }]),
      trees: ptsBoth([[-15.5, -12.5, 3], [-16.5, -10.8, 3], [-13, 20, 3], [-6.5, 18.5, 3], [7.5, -5.5, 3]]),
      rocks: crags,
      theme: {
        cover: 'snow', tuftN: 420, tuft: 0xa89c6a, ground: '#bfc7d0', blob: [[150, 160, 172], [40, 40, 40], .3], blade: [[.9, .85, .6], 120, 60, .35], bladeN: 6000, flowers: [],
        paths: [{ pts: [[-2, 24], [3, 14], [-3, 6], [0, 0]], col: 'rgba(118,108,96,.6)', w: 2.2 }, { pts: [[0, 0], [3, -6], [-3, -14], [2, -24]], col: 'rgba(118,108,96,.6)', w: 2.2 }],
        patches: [], debris: objBoth([{ x: -12.5, z: -3, rx: [0, 2.6], rz: [0, 2.6], n: 30 }, { x: -14.5, z: 9.5, rx: [0, 2.2], rz: [0, 2.2], n: 24 }, { x: 5, z: -19.5, rx: [0, 2], rz: [0, 2], n: 20 }]),
        bare: [{ x: 0, z: 0, rx: 30, rz: 30 }],
        grass: 0x9a9468, grassN: 500, bush: 0x50604a, ledgeTop: 0xdde4ea, moss: 0xe8eef2, stone: 0xaab2bc, snowCaps: 1,
        leaves: [[0x22392e, 0x274034, 0x1e3328], [0x22392e, 0x274034, 0x1e3328]], trunk: 0x3d2e24,
        rubble: 0x8e8f90,
        light: { hemi: [0xe4ecf8, 0x4a5464, .7], sun: [0xf2f4ff, 1.6], fog: [0x0e1116, 80, 170] }
      }
    };
  }

  /* ---------- 5. The Dead Marshes ---------- */
  {
    const pools = objBoth([{ x: -12, z: -2.5, r: 3.4, kind: 'marsh' }, { x: -5.5, z: 6.5, r: 2.4, kind: 'marsh' }, { x: 6.5, z: -9.5, r: 2.6, kind: 'marsh' },
      { x: -18, z: -13, r: 2.8, kind: 'marsh' }, { x: 17.5, z: 4, r: 2.2, kind: 'marsh' }, { x: -3, z: -15.5, r: 2.2, kind: 'marsh' }, { x: -20.5, z: 8, r: 2, kind: 'marsh' }]);
    MAPS.marsh = {
      name: 'The Dead Marshes',
      about: 'Black pools and reed beds under a grey haze, dead trees and the stumps of ancient walls. The pools are Difficult Terrain and block nothing; the hummocks give a little height.',
      hills: [{ x: 0, z: 0, r: 4, h: .6 }, { x: -9, z: -11, r: 3.5, h: .9 }, { x: 9, z: 11, r: 3.5, h: .9 }, { x: 14, z: -4, r: 3, h: .7 }, { x: -14, z: 4, r: 3, h: .7 }],
      walls: wallsBoth([[9.5, -16.2, 12.5, -15.8, 1.3]]),
      lowWalls: wallsBoth([[-9.5, 9.8, -6, 10.2, .5], [12.8, -12.5, 13.2, -9, .5], [-1.5, -5.7, 2.5, -5.3, .45], [5, -1.7, 9, -1.3, .8, 'barricade']]),
      ledges: wallsBoth([[-22, -.5, -17, 3.5, 1]]),   // the plinths of drowned monuments
      areas: pools,
      trees: ptsBoth([[-8.5, -11, 2], [-15, 0, 2], [3.5, -16, 2], [-21.5, -4, 2], [14.2, 11.8, 2], [-2, 10.8, 2]]),
      rocks: ptsBoth([[-6.5, -3.5, .7], [20.5, -11, .9]]),
      theme: {
        cover: 'mud', tuftN: 2600, tuft: 0x7f7a42, ground: '#4e4c34', blob: [[70, 66, 40], [30, 30, 20], .32], blade: [[.85, .8, .45], 80, 60, .5], flowers: ['#c8c4a0'], flowerN: 150,
        paths: [{ pts: [[3, 24], [-1, 14], [3, 7], [0, 0]], col: 'rgba(98,84,62,.45)', w: 1.2 }, { pts: [[0, 0], [-3, -7], [1, -14], [-3, -24]], col: 'rgba(98,84,62,.45)', w: 1.2 }],
        patches: [], debris: [], bare: [],
        grass: 0x7a7444, grassN: 1700, bush: 0x4a4a2c, moss: 0x4e5a34, stone: 0x8a8a7c, reeds: 0x7c7a48,
        leaves: [[0x3a3a2a, 0x3a3a2a, 0x3a3a2a], [0x3a3a2a, 0x3a3a2a, 0x3a3a2a]], trunk: 0x3b342c,
        marsh: 0x1f2a22, wisps: 1,
        light: { hemi: [0xd8dcc8, 0x2c2e22, .55], sun: [0xe0e4d0, 1.25], fog: [0x15170f, 60, 150] }
      }
    };
  }

  const MAP_ORDER = ['classic', 'forest', 'ruins', 'pass', 'marsh'];
  for (const k of MAP_ORDER) MAPS[k].id = k;
  window.MAPS = MAPS; window.MAP_ORDER = MAP_ORDER;
})();
