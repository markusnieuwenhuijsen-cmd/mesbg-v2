/* War Table – rules engine, part 4 of 16: the Mirror, Moria, Gundabad, Enchanting Song, Dragons and the Desolator. The parts share their names and load in this order (index.html). */
/* ================= Lothlórien: the Mirror of Galadriel ================= */
function placeMirror() {
  if (G.props && G.props.length) return;
  G.props = [];
  for (const g of alive().filter(m => m.gear.mirror)) {
    const sg = edgeSg(g.side), r = .79;
    for (let k = 0; k < 60; k++) {
      const a = (k % 12) / 12 * Math.PI * 2, d = 1.4 + Math.floor(k / 12) * .9, x = g.x + Math.sin(a) * d, z = g.z + sg * Math.abs(Math.cos(a)) * d;
      if (Math.hypot(x - g.x, z - g.z) - r - g.r > 6 || Math.abs(x) > HALF - r || Math.abs(z) > HALF - r || terrainBlock(x, z, r)) continue;
      if (G.models.some(o => o.alive && Math.hypot(o.x - x, o.z - z) < o.r + r + .05)) continue;
      G.props.push({ id: 100 + G.props.length, kind: 'mirror', owner: g.side, x, z, r, w: 3, d: 8 }); break;
    }
  }
}
const liveProps = () => (G && G.props || []).filter(o => !o.gone);
/* markers on the ground that models may stand over: the shards of Narsil, a Cave Drake's Nest, a Gold Marker */
const FLATPROP = ['shards', 'nest', 'gold', 'greatEye', 'livestock', 'stash'];
const OBSTACLEPROP = ['dwarfMirror', 'unholy'];   // in the way, but nobody strikes them
function moveMirror(o, x, z) {
  const gal = alive(o.owner).find(m => m.gear.mirror);
  if (gal && Math.hypot(x - gal.x, z - gal.z) - o.r - gal.r > 6) { refresh(); return flash('The Mirror must stand within 6″ of Galadriel.'); }
  if (!inZone(o.owner, x, z, o.r)) { refresh(); return flash('The Mirror must stand in your deployment zone.'); }
  if (terrainBlock(x, z, o.r) || G.models.some(m => m.alive && Math.hypot(m.x - x, m.z - z) < m.r + o.r + .02)) { refresh(); return flash('There is no room for the Mirror there.'); }
  o.x = x; o.z = z; G.ver++; refresh(); flash('The Mirror is set down.');
}
function mirrorPrio() {
  for (const o of liveProps().filter(o => o.kind === 'mirror')) if (alive(o.owner).some(m => (m.uid === 'galadriel' || m.uid === 'celeborn') && Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= .12)) return o.owner;
  return null;
}
async function mirrorFate() {
  for (const o of liveProps().filter(o => o.kind === 'mirror')) {
    const near = alive(o.owner).filter(m => isHero(m) && Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= 6 && m.F < (m.F0 != null ? m.F0 : (U(m).mwf || [0, 0, 0])[2]));
    if (!near.length) continue;
    const h = near.sort((a, b) => (b.F0 - b.F) - (a.F0 - a.F) || (TIERS[b.tier] ? TIERS[b.tier].rank : 0) - (TIERS[a.tier] ? TIERS[a.tier].rank : 0))[0];
    const n = h.F0 - h.F; h.F = h.F0; G.ver++;
    log(`The Mirror of Galadriel shows ${nm(h)} what may yet be: ${n} Fate restored.`, o.owner);
    tray('End Phase · Mirror', [{ label: `Mirror: ${nm(h)}`, side: o.owner, dice: [], ok: true, res: `+${n} Fate` }]);
  }
}
/* The Mirror is a Heavy Object (Defence 8, 3 Wounds): enemies touching it and not in a fight strike it in the Fight Phase */
async function attackProps() {
  for (const o of liveProps().filter(o => !o.carried && !OBSTACLEPROP.includes(o.kind) && o.kind !== 'campfire' && !FLATPROP.includes(o.kind))) {
    const foes = alive(other(o.owner)).filter(m => Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= .12 && !engaged(m) && !m.prone && !m.fx.transfix && !m.st.knocked);
    if (!foes.length) continue;
    const groups = [];
    for (const m of foes) {
      const st = S(m), need = woundNeed(m.fx.bladewrath ? 6 : st.s, o.d);
      if (!need) { groups.push({ label: `${nm(m)} → ${propName(o)}: S${st.s} vs D${o.d}`, side: m.side, dice: [], ok: false, res: 'cannot harm it' }); continue; }
      for (let i = 0; i < st.a && o.w > 0; i++) {
        await rollGate(groups, m.side, `Strikes at ${propName(o)}`, { text: 'Every model touching it strikes' });
        const r = need.map(() => d6()), ok = r.every((v, k) => v >= need[k]);
        groups.push({ label: `${nm(m)} strikes ${propName(o)} (${need.join('/')}+)`, side: m.side, dice: r, ok, res: ok ? 'a crack' : 'no harm' });
        if (ok) o.w--;
      }
      if (o.w <= 0) break;
    }
    const pn = o.kind === 'drum' ? propName(o)[0].toUpperCase() + propName(o).slice(1) : 'The Mirror of Galadriel';
    log(o.w > 0 ? `${pn} is struck: ${o.w} Wound${o.w > 1 ? 's' : ''} left.` : `${pn} is ${o.kind === 'drum' ? 'smashed' : 'shattered'}.`, other(o.owner));
    if (o.w <= 0) o.gone = 1;
    G.ver++; tray(`Fight · ${propName(o)}`, groups);
  }
}
/* ================= Depths of Moria ================= */
const propName = o => o.kind === 'campfire' ? 'the Campfire' : o.kind === 'unholy' ? 'the Marker of a slain Nazgûl' : o.kind === 'livestock' ? 'the Livestock' : o.kind === 'stash' ? 'a Stash Marker' : o.kind === 'dwarfMirror' ? 'a Dwarven Mirror' : o.kind === 'greatEye' ? 'the Great Eye Marker' : o.kind === 'nest' ? 'the Nest' : o.kind === 'gold' ? 'a Gold Marker' : o.kind === 'drum' ? (o.drumKind === 'blackshield' ? 'the Blackshield Drum' : 'the Goblin Drum') : 'the Mirror';
const touchProp = (m, o) => Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= .12;
const crewOf = o => alive(o.owner).filter(m => m.drumOf === o.id);
const isDrummer = m => m.drumOf != null;
/* a Goblin Drum plays if one of its Drummers started the turn touching it and is not in a fight;
   a Blackshield Drum plays while its Drummer and Drum Bearer touch each other and one of them is free */
function drumPlaying(o) {
  if (!o || o.gone || o.kind !== 'drum' || !G.turn) return false;
  const crew = crewOf(o);
  if (o.carried) return crew.length >= 2 && touching(crew[0], crew[1]) && crew.some(c => !engaged(c));
  return crew.some(c => (o.start || []).includes(c.id) && !engaged(c) && touchProp(c, o));
}
function placeDrums() {
  for (const d of G.models.filter(m => m.drumHolder)) {
    const crew = G.models.filter(m => m.drumOf === d.drumHolder.id);
    const o = d.drumHolder; delete d.drumHolder;
    if (o.carried) { syncDrum(o); G.props.push(o); continue; }
    const c = crew[0], sg = edgeSg(c.side);
    for (let k = 0; k < 48; k++) {
      const a = k * 2.39996, dd = c.r + o.r + .02 + Math.floor(k / 12) * .4, x = c.x + Math.sin(a) * dd, z = c.z + sg * Math.abs(Math.cos(a)) * dd;
      if (!inZone(c.side, x, z, o.r) || terrainBlock(x, z, o.r) || G.models.some(q => q.alive && Math.hypot(q.x - x, q.z - z) < q.r + o.r + .02) || G.props.some(p => Math.hypot(p.x - x, p.z - z) < p.r + o.r)) continue;
      o.x = x; o.z = z; break;
    }
    G.props.push(o);
  }
}
/* the Blackshield Drum rides on the back of its Bearer */
function syncDrum(o) {
  const b = crewOf(o)[1] || crewOf(o)[0]; if (!b) return;
  o.x = b.x; o.z = b.z;
}
function moveDrum(o, x, z) {
  const crew = crewOf(o);
  if (!crew.some(c => Math.hypot(x - c.x, z - c.z) - o.r - c.r <= 1)) { refresh(); return flash('The Drum must stand within 1″ of one of its Drummers.'); }
  if (!inZone(o.owner, x, z, o.r)) { refresh(); return flash('The Drum must stand in your deployment zone.'); }
  if (terrainBlock(x, z, o.r) || G.models.some(m => m.alive && Math.hypot(m.x - x, m.z - z) < m.r + o.r + .02)) { refresh(); return flash('There is no room for the Drum there.'); }
  o.x = x; o.z = z; G.ver++; refresh(); flash('The Drum is set down.');
}
/* a Drummer touching the Goblin Drum may carry it at half his Move; it is set down behind him */
const carrying = m => isDrummer(m) && (m.st.carry || isAI(m.side)) && liveProps().some(o => o.id === m.drumOf && !o.carried && touchProp(m, o));
function carryDrum(m) {
  const o = liveProps().find(p => p.id === m.drumOf); if (!o || o.carried) return null;
  const prev = { id: o.id, x: o.x, z: o.z };
  for (let k = 0; k < 16; k++) {
    const a = m.rot + Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .39, d = m.r + o.r + .03;
    const x = m.x + Math.sin(a) * d, z = m.z + Math.cos(a) * d;
    if (Math.abs(x) > HALF - o.r || Math.abs(z) > HALF - o.r || terrainBlock(x, z, o.r) || G.models.some(q => q.alive && q !== m && Math.hypot(q.x - x, q.z - z) < q.r + o.r + .02)) continue;
    o.x = x; o.z = z; G.ver++; return prev;
  }
  return prev;
}
function takeUpDrum(dead) {
  const o = G.props && G.props.find(p => p.id === dead.drumOf && !p.gone); dead.drumOf = null; if (!o) return;
  const want = o.drumKind === 'blackshield' ? 'bs_w' : 'gob_w';
  const nw = alive(dead.side).filter(m => m.uid === want && !isDrummer(m) && edge(m, dead) <= 1).sort((a, b) => edge(a, dead) - edge(b, dead))[0];
  if (nw) { nw.drumOf = o.id; nw.crewRole = dead.crewRole; refigure(nw); log(`Take up the Drum: ${nm(nw)} takes the place of the fallen Drummer.`, dead.side); }
  else if (o.carried && !crewOf(o).length) { o.gone = 1; log(`${propName(o)[0].toUpperCase() + propName(o).slice(1)} falls silent for good.`, dead.side); }
}
/* Destroying the Drum: an enemy that touched it all turn and did nothing but move breaks it in the End Phase */
async function breakDrums() {
  const ids = fightingIds();
  for (const o of liveProps().filter(o => o.kind === 'drum' && !o.carried)) {
    const who = alive(other(o.owner)).find(m => touchProp(m, o) && canBurn(m, ids)); if (!who) continue;
    o.gone = 1; G.ver++; log(`${nm(who)} smashes ${propName(o)}.`, who.side);
    tray('End Phase · the Drum', [{ label: `${nm(who)} breaks the Drum`, side: who.side, dice: [], ok: true, res: 'destroyed' }]);
  }
}
function drumStart() { for (const o of liveProps().filter(o => o.kind === 'drum' && !o.carried)) o.start = crewOf(o).filter(c => touchProp(c, o)).map(c => c.id); }
/* a fight within 18″ of a Drum being played, with a Moria Goblin in it, may re-roll one Duel dice (not with a banner) */
function drumFor(f, side) {
  const ids = f[side].concat(f.sup[side]);
  return liveProps().some(o => o.kind === 'drum' && o.owner === side && drumPlaying(o) && ids.some(i => { const m = G.models[i]; return mGoblin(m) && Math.hypot(m.x - o.x, m.z - o.z) - m.r <= 18; }));
}
/* ---------- the Balrog ---------- */
async function andFlame() {
  for (const s of ['good', 'evil']) {
    const b = alive(s).find(m => flag(m, 'andFlame')); if (!b || G.sides[s].flameUsed || b.fx.transfix) continue;
    const near = alive(other(s)).filter(o => edge(b, o) <= 3 && !o.ablaze); if (!near.length) continue;
    let t = null;
    if (isAI(s)) t = window.AI && AI.flameTarget ? AI.flameTarget(b, near) : null;
    else {
      const r = await ask(`<h3>…and Flame</h3><p>Once per game the Balrog may wreathe itself in fire: one enemy within 3″ is Set Ablaze on a 2+. After that, <b>Shadow…</b> is lost and shots at the Balrog hit as normal.</p>
        <div class="choice">${near.map((o, i) => `<label><input type="radio" name="ft" value="${o.id}"${i ? '' : ' checked'}> <span>${esc(nm(o))}</span></label>`).join('')}</div>
        <div class="btnrow"><button class="seal" data-v="y">Set Ablaze</button><button data-v="n">Not yet</button></div>`, s);
      if (r.v === 'y') t = G.models[+r.vals.ft];
    }
    if (!t) continue;
    G.sides[s].flameUsed = 1;
    await rollGate(null, s, 'Set Ablaze', { text: nm(t), need: 2 });
    const r = d6(), ok = r >= 2;
    if (ok) t.ablaze = 1;
    log(`…and Flame: the Balrog bursts into fire and loses its Shadow. ${ok ? nm(t) + ' is Set Ablaze.' : nm(t) + ' escapes the flames.'}`, s);
    tray('Shoot Phase · …and Flame', [{ label: `${nm(t)} (2+)`, side: s, dice: [r], ok, res: ok ? 'Set Ablaze' : 'escapes' }]);
    G.ver++;
  }
}
async function burnAblaze() {
  for (const m of alive().filter(m => m.ablaze)) {
    const groups = [];
    await woundRoll({ str: 5, tgt: m, groups, label: `Ablaze: S5 → ${nm(m)}` });
    tray('End Phase · Ablaze', groups);
    if (!m.alive) log(`${nm(m)} burns.`, other(m.side));
  }
}
async function smother(m, forAI) {
  if (!m.ablaze) return;
  if (canActivate(m, forAI) && G.cur !== m.id) return flash(canActivate(m, forAI));
  if (m.st.moved) return flash(`${nm(m)} has already moved this turn.`);
  if (!await beginActivation(m)) return;
  m.ablaze = 0; m.prone = 1; m.st.moved = .001; m.st.noMove = 1; setProne(m); G.ver++;
  log(`${nm(m)} throws himself down and puts out the flames.`, m.side);
  finishActivation(m); afterAction();
}
/* fire on burning models */
const flameG = new THREE.Group(); scene.add(flameG); let flameSig = '';
const flameMat = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending });
const flameMat2 = new THREE.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending });
function updateFlames(now) {
  if (!G) { if (flameG.children.length) { while (flameG.children.length) flameG.remove(flameG.children[0]); flameSig = ''; } return; }
  const burning = G.models.filter(m => m.alive && (m.ablaze || (flag(m, 'andFlame') && G.sides[m.side] && G.sides[m.side].flameUsed)));
  const sig = burning.map(m => m.id).join(',');
  if (sig !== flameSig) {
    flameSig = sig; while (flameG.children.length) flameG.remove(flameG.children[0]);
    for (const m of burning) {
      const g = new THREE.Group(), big = flag(m, 'andFlame') ? 2.2 : 1;
      for (let i = 0; i < 7; i++) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(.08 * big, .38 * big, 6), i % 2 ? flameMat2 : flameMat);
        const a = i / 7 * Math.PI * 2; c.position.set(Math.sin(a) * m.r * .6, (.3 + (i % 3) * .25) * big, Math.cos(a) * m.r * .6); c.userData.ph = i * 1.7; g.add(c);
      }
      g.userData.mid = m.id; flameG.add(g);
    }
  }
  for (const g of flameG.children) {
    const m = G.models[g.userData.mid], o = objs[m.id]; if (!o) continue;
    g.position.copy(o.position); g.visible = o.visible && !reduce;
    for (const c of g.children) { const k = .75 + .35 * Math.sin(now * .012 + c.userData.ph); c.scale.set(1, k, 1); }
  }
}
/* ---------- the Watcher in the Water (no water features yet: From the Deep places it anywhere) ---------- */
function tentacleSpot(w, x, z) {
  if (Math.abs(x) > HALF - w.r || Math.abs(z) > HALF - w.r) return 'too close to the table edge';
  if (blockedAt(x, z, w)) return 'no room there';
  if (alive(other(w.side)).some(o => edge(o, { x, z, r: w.r }) <= 1 + 1e-6)) return 'within 1″ of an enemy';
  return '';
}
function riseWatcher(w, x, z) {
  w.x = x; w.z = z; w.alive = 1; w.reserve = 0; w.arrived = G.turn; w.st = {};
  const foe = alive(other(w.side)).sort((a, b) => cdist(a, w) - cdist(b, w))[0];
  if (foe) w.rot = Math.atan2(foe.x - x, foe.z - z);
  refigure(w); G.ver++;
  log(`From the Deep: ${nm(w)} rises out of the dark.`, w.side);
}
async function fromTheDeep() {
  for (const w of G.models.filter(m => m.reserve && flag(m, 'fromTheDeep'))) {
    const s = w.side;
    let call;
    if (isAI(s)) { const p = window.AI && AI.watcherSpot ? AI.watcherSpot(w) : null; call = !!p && (p.v > 1.5 || G.turn >= 3); }
    else call = (await ask(`<h3>From the Deep</h3><p>${esc(nm(w))} waits below. Call it now? On a 3+ it rises anywhere on the table, not within 1″ of an enemy. It cannot charge the turn it arrives.</p><div class="btnrow"><button class="seal" data-v="y">Call it</button><button data-v="n">Not yet</button></div>`, s)).v === 'y';
    if (!call) continue;
    await rollGate(null, s, 'From the Deep', { text: nm(w), need: 3 });
    const r = d6(), ok = r >= 3;
    tray(`Turn ${G.turn} · From the Deep`, [{ label: `${nm(w)} (3+)`, side: s, dice: [r], ok, res: ok ? 'rises' : 'stays below' }]);
    if (!ok) { log(`${nm(w)} stirs below but does not rise.`, s); continue; }
    if (isAI(s)) {
      const p = window.AI && AI.watcherSpot ? AI.watcherSpot(w) : null;
      if (p) riseWatcher(w, p.x, p.z);
      continue;
    }
    await new Promise(res => { G.placeW = { id: w.id, res }; refresh(); flash(`Click where ${nm(w)} rises: anywhere, but not within 1″ of an enemy.`); });
  }
}
/* ---------- Mercenary Ambush (Goblin Mercenaries, Army of Gundabad) ----------
   A Warband of only Goblin Mercenaries under their Captain may stay off the table (reserve) and arrive in or against a piece of terrain that is
   large enough for all of it. Which pieces are: woods (inside or touching), and ruins and rocks (in base contact; pieces close together count as one). */
function canAmbush(side, wb) {
  const ms = G.models.filter(m => m.side === side && m.wb === wb), rest = G.models.some(m => m.side === side && m.wb !== wb && !m.reserve && !m.engine);
  return rest && ms.length > 1 && ms.every(m => flag(m, 'ambush')) && ms.some(m => m.captain);
}
async function keepAmbush(side, wb) {
  if (isAI(side)) return true;
  return (await ask(`<h3>Mercenary Ambush</h3><p>Keep the Warband of ${esc(nm(capOf(side, wb)))} in reserve? From turn 2, at the end of your Activation Phase, the Captain takes an Intelligence Test to arrive in or behind a piece of terrain.</p><div class="btnrow"><button class="seal" data-v="y">Keep in reserve</button><button data-v="n">Deploy now</button></div>`, side)).v === 'y';
}
/* rectangles and circles that touch or nearly touch form one ruin or rocky outcrop */
function ambushPieces() {
  const solid = WALLS.map(w => ({ x0: w[0], z0: w[1], x1: w[2], z1: w[3], r: 0 })).concat(ROCKS.map(([x, z, r]) => ({ x0: x, z0: z, x1: x, z1: z, r }))), groups = [];
  const gap = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1)) - a.r - b.r;
  for (const s of solid) { const near = groups.filter(g => g.some(o => gap(o, s) <= 1.5)); for (const g of near) groups.splice(groups.indexOf(g), 1); groups.push([s].concat(...near)); }
  return AREAS.filter(a => a.kind === 'wood').map(a => ({ wood: a })).concat(groups.map(parts => ({ parts })));
}
function ambushCands(p, r) {
  const out = [], ring = (x, z, R) => { const n = Math.ceil(R * 2 * Math.PI / .2); for (let k = 0; k < n; k++) out.push({ x: x + Math.sin(k / n * Math.PI * 2) * R, z: z + Math.cos(k / n * Math.PI * 2) * R }); };
  if (p.wood) {
    const { x, z, r: R } = p.wood; ring(x, z, R + r + .01);
    for (let a = -R; a <= R; a += .3) for (let b = -R; b <= R; b += .3) if (Math.hypot(a, b) + r <= R) out.push({ x: x + a, z: z + b });
  } else for (const s of p.parts) {
    if (s.r) { ring(s.x0, s.z0, s.r + r + .01); continue; }
    const o = r + .06, x0 = s.x0 - o, x1 = s.x1 + o, z0 = s.z0 - o, z1 = s.z1 + o;
    // along the four faces; a base standing off a corner would not touch the wall
    for (let x = s.x0 - .2; x <= s.x1 + .2; x += .1) out.push({ x, z: z0 }, { x, z: z1 });
    for (let z = s.z0 - .2; z <= s.z1 + .2; z += .1) out.push({ x: x0, z }, { x: x1, z });
  }
  return out;
}
/* a place for every model of the Warband from these spots, the Captain first, as near to pt as possible; null when they do not all fit */
function ambushFit(ms, cands, pt) {
  const en = alive(other(ms[0].side)), probe = ms[0];
  const ok = cands.filter(c => !blockedAt(c.x, c.z, probe, 1) && !en.some(e => Math.hypot(c.x - e.x, c.z - e.z) - e.r - probe.r < (hasCZ(e) ? 1 : .06)))
    .map(c => Object.assign(c, { d: Math.hypot(c.x - pt.x, c.z - pt.z) })).sort((a, b) => a.d - b.d);
  const out = [];
  for (const c of ok) { if (out.length === ms.length) break; if (out.every(o => Math.hypot(o.x - c.x, o.z - c.z) >= 2 * probe.r + .01)) out.push(c); }
  return out.length === ms.length ? out : null;
}
/* Reinforcements (Rules Manual p.37): from a point on the table edge, the others within 3" of it, straight in up to their Move */
function ambushEdge(ms, pt) {
  const L = HALF, m = ms[0], dist = [L - pt.x, L + pt.x, L - pt.z, L + pt.z], k = dist.indexOf(Math.min(...dist)), cl = v => Math.max(-L + 3.5, Math.min(L - 3.5, v)), c = [];
  for (let u = -3; u <= 3; u += .25) for (let v = m.r + .01; v <= S(m).mv; v += .25) {
    const at = v => k < 2 ? { x: (k ? -1 : 1) * (L - v), z: cl(pt.z) + u } : { x: cl(pt.x) + u, z: (k === 2 ? 1 : -1) * (L - v) };
    let cost = 0, clear = true; for (let q = m.r + .01; q <= v; q += .25) { const p = at(q); if (terrainBlock(p.x, p.z, m.r, 1)) { clear = false; break; } cost += .25 * costMul(m, p.x, p.z); }
    if (clear && cost <= S(m).mv) c.push(at(v));
  }
  return ambushFit(ms, c, k < 2 ? { x: (k ? -1 : 1) * L, z: cl(pt.z) } : { x: cl(pt.x), z: (k === 2 ? 1 : -1) * L });
}
const ambushMen = cap => [cap].concat(G.models.filter(m => m.side === cap.side && m.wb === cap.wb && m.reserve && m !== cap));
/* the places a Warband could take now, one for each piece of terrain (or, if no piece will do, for points along the edges) nearest to pt */
function ambushPlans(ms, pt) {
  const plans = ambushPieces().map(p => ambushFit(ms, ambushCands(p, ms[0].r), pt)).filter(Boolean);
  if (plans.length) return plans;
  const L = HALF, pts = [];
  // Reconnoitre (Matched Play Guide p.20): whoever may arrive from any edge comes from his own
  if (scenOf().arrive === 'edge') { const z = edgeSg(ms[0].side) * L; for (let a = -L + 6; a <= L - 6; a += 4) pts.push({ x: a, z }); return pts.map(p => ambushEdge(ms, p)).filter(Boolean); }
  for (let a = -L + 4; a <= L - 4; a += 4) pts.push({ x: a, z: L }, { x: a, z: -L }, { x: L, z: a }, { x: -L, z: a });
  return pts.concat(pt).map(p => ambushEdge(ms, p)).filter(Boolean);
}
const planDist = (plan, pt) => Math.min(...plan.map(s => Math.hypot(s.x - pt.x, s.z - pt.z)));
function ambushArrive(ms, plan) {
  ms.forEach((m, i) => {
    m.x = plan[i].x; m.z = plan[i].z; m.alive = 1; m.reserve = 0; m.arrived = G.turn; m.st = { act: 2, noMove: 1, hcMoved: G.turn };   // it cannot move this turn, not even after a Heroic Combat
    const foe = nearestFoe(m); if (foe !== m) m.rot = Math.atan2(foe.x - m.x, foe.z - m.z);
    refigure(m);
  });
  G.ver++; log(`Mercenary Ambush: ${nm(ms[0])} and his Warband spring from hiding!`, ms[0].side); refresh();
}
async function mercenaryAmbush(side) {
  if (G.turn < 2) return;
  for (const cap of G.models.filter(m => m.side === side && m.reserve && !m.wait && m.captain && flag(m, 'ambush'))) {
    const ms = ambushMen(cap), foes = alive(other(side)), mid = foes[0] || { x: 0, z: 0 };
    if (!ambushPlans(ms, mid).length) { log(`Mercenary Ambush: there is no room for the Warband of ${nm(cap)} this turn.`, side); continue; }
    const groups = []; await intGate(cap, groups);
    const ok = intTest(cap, groups), by = ok ? side : other(side); tray(`Turn ${G.turn} · Mercenary Ambush`, groups);
    let plan = null, go;
    if (isAI(side)) {   // the piece of terrain nearest to an enemy; it waits for a good one until turn 4
      for (const e of foes) for (const p of ambushPlans(ms, e)) { const d = planDist(p, e); if (!plan || d < plan.d) plan = Object.assign(p, { d }); }
      if (!plan) plan = Object.assign(ambushPlans(ms, mid)[0], { d: 99 });
    }
    if (isAI(by)) go = ok && plan && (plan.d <= 8 || G.turn >= 4);
    else go = (await ask(`<h3>Mercenary Ambush</h3><p>${ok ? `${esc(nm(cap))} passed his Intelligence Test: do his Goblins arrive now? You then click the place.` : `${esc(nm(cap))} failed his Intelligence Test, so <b class="${by}">${SIDE[by].naam}</b> decides: do the Goblin Mercenaries arrive now?`}</p><div class="btnrow"><button ${ok ? 'class="seal"' : ''} data-v="y">They arrive</button><button ${ok ? '' : 'class="seal"'} data-v="n">Not yet</button></div>`, by)).v === 'y';
    if (!go) { log(`The Goblin Mercenaries stay hidden (${ok ? 'test passed' : 'test failed'}).`, side); continue; }
    if (isAI(side)) { ambushArrive(ms, plan); continue; }
    await new Promise(res => { G.placeW = { id: cap.id, res, ambush: 1 }; refresh(); flash('Click a wood, ruin or rock: the Warband is placed there, as near to your click as it can.'); });
  }
}
function clickAmbush(cap, pt) {
  const ms = ambushMen(cap), best = ambushPlans(ms, pt).sort((a, b) => planDist(a, pt) - planDist(b, pt))[0];
  if (!best || planDist(best, pt) > 4) return flash('Not there: no terrain large enough for the whole Warband within 4″ of that spot, outside enemy Control Zones.');
  const res = G.placeW.res; G.placeW = null; ambushArrive(ms, best); if (res) res();
}
function clickWatcher(pt) {
  if (G.placeW.arrive) return clickArrive(pt);
  if (G.placeW.spot) return clickSpot(pt);
  if (G.placeW.ambush) return clickAmbush(G.models[G.placeW.id], pt);
  const w = G.models[G.placeW.id], why = tentacleSpot(w, pt.x, pt.z);
  if (why) return flash(`Not there: ${why}.`);
  const res = G.placeW.res; G.placeW = null; riseWatcher(w, pt.x, pt.z); refresh(); if (res) res();
}
/* a model hit by the Fiery Lash or Grasping Tentacles (and not slain) is dragged into base contact */
function dragTo(t, m) {
  if (!t.alive || touching(t, m)) return;
  if (flag(t, 'immovable')) { log(`${nm(t)} is an Immovable Object and cannot be dragged.`, t.side); return; }
  const L = cdist(t, m) || 1, bx = (t.x - m.x) / L, bz = (t.z - m.z) / L, d = m.r + t.r + .02, x0 = t.x, z0 = t.z;
  for (let k = 0; k < 48; k++) {
    const a = (k % 2 ? 1 : -1) * Math.ceil((k % 24) / 2) * .26, ca = Math.cos(a), sa = Math.sin(a);
    const x = m.x + (bx * ca - bz * sa) * d, z = m.z + (bx * sa + bz * ca) * d;
    if (endBlocked(t, x, z, m)) continue;
    if (k < 24 && alive(m.side).some(o => o !== m && Math.hypot(o.x - x, o.z - z) - o.r - t.r <= .1)) continue;
    t.x = x; t.z = z; animPath(t, [[x0, z0], [x, z]]); G.ver++;
    log(`${nm(t)} is dragged into contact with ${nm(m)}.`, m.side); return;
  }
}
/* Shaman powers that need the board */
function inRuins(m) {
  const near = (list, r) => list.some(w => m.x > w[0] - r && m.x < w[2] + r && m.z > w[1] - r && m.z < w[3] + r);
  return near(WALLS, m.r + 1) || near(LOWWALLS, m.r + 1) || ROCKS.some(([x, z, rr]) => Math.hypot(m.x - x, m.z - z) <= rr + m.r + 1);
}
/* knocked Prone by a Magical Power or special rule: a Cavalry model is Knocked Flying, so its rider takes a Strength 3 hit (Thrown Rider Table) */
async function knockOver(o, groups, src) {
  knockDown(o); await flushThrown(groups);
}
async function tremorLine(m, groups) {
  const foe = alive(other(m.side)).sort((a, b) => cdist(a, m) - cdist(b, m))[0]; if (!foe) return;
  await rollGate(groups, m.side, 'Tremor', { text: 'D3 + 3″' });
  const n = d3() + 3, L = cdist(foe, m) || 1, dx = (foe.x - m.x) / L, dz = (foe.z - m.z) / L;
  groups.push({ label: 'Tremor: D3+3″', side: m.side, dice: [n - 3], ok: true, res: `${n}″ towards ${nm(foe)}` });
  const ax = m.x + dx * m.r, az = m.z + dz * m.r, bx = ax + dx * n, bz = az + dz * n;
  const under = new Set();
  for (const o of alive()) {
    if (o === m) continue;
    const t = Math.max(0, Math.min(1, ((o.x - ax) * (bx - ax) + (o.z - az) * (bz - az)) / (n * n)));
    if (Math.hypot(o.x - (ax + (bx - ax) * t), o.z - (az + (bz - az) * t)) <= o.r + .05) under.add(o);
  }
  for (const o of [...under]) for (const q of alive()) if (q !== m && q.side !== o.side && touching(q, o)) under.add(q);
  for (const o of under) { if (flag(o, 'fly')) continue; await woundRoll({ by: 'magic', src: m, str: 4, tgt: o, groups, label: `Tremor S4 → ${nm(o)}` }); if (o.alive) await knockOver(o, groups, m); }
  log(`The ground splits for ${fmt(n)}: ${under.size} model${under.size === 1 ? '' : 's'} thrown down.`, m.side);
}
/* ================= Lothlórien: Enchanting Song (Wood Elf Sentinel) ================= */
const SONGS = { hymn: ['Hymn of Elbereth', 'A friend within 12″ automatically passes every Courage Test until the End Phase.'], lay: ['Lay of Gondolin', 'This Sentinel and all friends within 3″ gain Terror until the End Phase.'], madrigal: ['Eldamar Madrigal', 'An enemy within 12″ that is not in combat takes an Intelligence Test; if it fails, you move it (it may not charge) and it cannot act later this turn.'] };
const canSing = m => flag(m, 'song') && !m.st.sang && m.alive && !m.fx.transfix && G.phase === 'move' && m.side === G.active && (!canActivate(m) || G.cur === m.id);
async function songMenu(m) {
  if (!canSing(m)) return flash('This Sentinel cannot sing now.');
  const r = await ask(`<h3>Enchanting Song – ${esc(nm(m))}</h3><div class="choice">${Object.entries(SONGS).map(([k, [n, t]]) => `<label><input type="radio" name="song" value="${k}"> <span><b>${n}</b><br><small>${esc(t)}</small></span></label>`).join('')}</div>
    <div class="btnrow"><button class="seal" data-v="ok">Sing</button><button data-v="x">Cancel</button></div>`, m.side);
  if (r.v !== 'ok') return;
  const ch = document.querySelector('#box input[name=song]:checked'), k = ch ? ch.value : r.vals && r.vals.song;
  if (!k) return flash('Choose a song.');
  if (!await beginActivation(m)) return;
  if (k === 'lay') return singSong(m, 'lay', m);
  G.pick = { caster: m.id, key: 'song_' + k, rng: 12, friend: k === 'hymn' };
  refresh();
}
/* ================= Reclamation of Moria ================= */
/* Loremaster (Flói): once in his Activation, for a Will point, an enemy within 12" that he sees; friends within 6" of him have +1 To Wound against it until the turn ends */
const canLore = m => !!flag(m, 'loremaster') && m.st.lore == null && m.alive && !m.fx.transfix && will(m) > 0 && G.phase === 'move' && m.side === G.active && (!canActivate(m) || G.cur === m.id);
function loreTarget(m, t) {
  if (t.side === m.side) return 'choose an enemy';
  if (warded(t, m.side)) return 'protected by the Valar';
  if (edge(m, t) > 12) return 'out of range (12″)';
  return canSee(m, t) ? '' : 'no line of sight';
}
async function aimLore(m) {
  if (!canLore(m) || !await beginActivation(m)) return;
  G.pick = { caster: m.id, key: 'lore', rng: 12 }; refresh();
}
function loremaster(m, t) {
  G.pick = null; spendWill(m, 1); m.st.lore = t.id; undo.length = 0; G.ver++;
  log(`Loremaster: ${nm(m)} spends a Will point and names ${nm(t)}. Friendly models within 6″ of him have +1 To Wound against it this turn.`, m.side); refresh();
}
const loreMod = (m, t) => alive(m.side).some(f => f.st.lore === t.id && (f === m || edge(f, m) <= 6)) ? 1 : 0;
/* The Living Lore (Flói): a friend slays an enemy Hero or Monster that he can see. Called while the slain model still stands */
function livingLore(t, src) {
  if (!src || src.side === t.side || !(isHero(t) || isMonster(t))) return;
  for (const f of alive(src.side)) if (flag(f, 'livingLore') && f.W < U(f).mwf[1] && canSee(f, t)) { f.W++; log(`The Living Lore: ${nm(f)} regains a Will point.`, f.side); }
}
/* Balin's Last Stand: a Dwarf Hero who would be Trapped if he lost his Combat may declare a Heroic Defence for free */
function lastStandDefence(m) {
  if (armyOf(m) !== 'RM' || G.phase !== 'fight' || !isHero(m) || !kwHas(m, 'Dwarf')) return false;
  const f = G.fights.find(f => !f.done && f[m.side].includes(m.id)); if (!f) return false;
  if (m.prone) return true;
  const B = barrierOf(f); if (B && B.safe && B.d.side === m.side) return false;   // a defender does not have to Back Away
  return !backAwaySpot(m, f[other(m.side)].map(i => G.models[i]).filter(o => o.alive));
}
/* Reclaim Moria: 2 Victory Points more for the side that controls more markers at the end, never above 20 */
function reclaimVP(vp, rows) {
  for (const s of ['good', 'evil']) if (G.sides[s].key === 'RM') {
    const held = k => objLive().filter(o => objHolder(o) === k).length, n = Math.min(2, 20 - vp[s]);
    if (held(s) > held(other(s)) && n > 0) { vp[s] += n; rows[s].push(['Reclaim Moria: more objectives than the enemy', n]); }
  }
}
/* ================= Expedition to the East ================= */
/* Unlikely Allies: a Dwarf within 1" of a Gondor model, or the other way round, re-rolls a natural 1 To Wound */
const unlikelyAllies = m => armyOf(m) === 'EE' && [['Dwarf', 'Gondor'], ['Gondor', 'Dwarf']].some(([a, b]) => kwHas(m, a) && alive(m.side).some(o => o !== m && kwHas(o, b) && !hiddenM(o) && edge(o, m) <= 1 + 1e-6));
/* Spoils of War: the opponent secretly hides a treasure in a piece of terrain before anybody deploys; a model that ends its Activation touching a piece may
   search it. G.sides[s] keeps `treasure` (the number of the piece in spoilsPieces), `searched` (the pieces found empty) and `spoils` (1 once it is found).
   A piece is a wood with its trees, a stretch of marsh, water or rubble, a hill, or walls, rocks and ledges that stand close together. */
let spoilsMemo = { map: null, list: [] };
function spoilsPieces() {
  if (spoilsMemo.map === MAP) return spoilsMemo.list;
  const gap = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1)) - a.r - b.r;
  const box = w => ({ x0: w[0], z0: w[1], x1: w[2], z1: w[3], r: 0 }), disc = (x, z, r) => ({ x0: x, z0: z, x1: x, z1: z, r });
  const join = (parts, near) => { const gs = []; for (const s of parts) { const hit = gs.filter(g => g.some(o => gap(o, s) <= near)); for (const g of hit) gs.splice(gs.indexOf(g), 1); gs.push([s].concat(...hit)); } return gs; };
  const out = [], add = (kind, groups) => { for (const parts of groups) out.push({ kind, parts }); };
  for (const kind of ['wood', 'marsh', 'water', 'rubble']) add(kind, join(AREAS.filter(a => a.kind === kind).map(a => disc(a.x, a.z, a.r)), .1));
  add('hill', HILLS.map(h => [disc(h.x, h.z, h.r)]));
  const solid = WALLS.map(w => Object.assign(box(w), { k: 'ruins' })).concat(LEDGES.map(w => Object.assign(box(w), { k: 'rock shelf' })), LOWWALLS.map(w => Object.assign(box(w), { k: 'low wall' })), ROCKS.map(([x, z, r]) => Object.assign(disc(x, z, r), { k: 'rocks' })));
  for (const parts of join(solid, 1.5)) out.push({ kind: ['ruins', 'rock shelf', 'low wall', 'rocks'].find(k => parts.some(p => p.k === k)), parts });
  add('tree', TREES.filter(([x, z]) => !areaAt(x, z) && !solid.some(o => gap(o, disc(x, z, .35)) <= 1.5)).map(([x, z]) => [disc(x, z, .35)]));
  // a piece that no base can reach is no fair hiding place
  const list = out.filter(p => spoilsSpots(p, .5).some(([x, z]) => Math.abs(x) <= HALF - .5 && Math.abs(z) <= HALF - .5 && !terrainBlock(x, z, .5, 1)));
  list.forEach((p, i) => { p.id = i; });
  spoilsMemo = { map: MAP, list }; return list;
}
/* how far a base is from a piece (0 or less: it touches it) */
const pieceGap = (p, x, z, r) => Math.min(...p.parts.map(s => Math.hypot(Math.max(0, s.x0 - x, x - s.x1), Math.max(0, s.z0 - z, z - s.z1)) - s.r - r));
const TOUCH_T = .12;   // a base cannot stand closer than .05″ to a wall
/* spots round a piece from which a base of radius r touches it */
function spoilsSpots(p, r) {
  const out = [], o = r + .08;
  for (const s of p.parts) {
    if (s.r) { const R = s.r + o - .02, n = Math.max(8, Math.ceil(R * 2.5)); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; out.push([s.x0 + Math.sin(a) * R, s.z0 + Math.cos(a) * R]); } continue; }
    const nx = Math.max(1, Math.round((s.x1 - s.x0) / 1.5)), nz = Math.max(1, Math.round((s.z1 - s.z0) / 1.5));
    for (let i = 0; i <= nx; i++) { const x = s.x0 + (s.x1 - s.x0) * i / nx; out.push([x, s.z0 - o], [x, s.z1 + o]); }
    for (let i = 0; i <= nz; i++) { const z = s.z0 + (s.z1 - s.z0) * i / nz; out.push([s.x0 - o, z], [s.x1 + o, z]); }
  }
  return out;
}
/* "the wood in the north-west", north being the far edge of the table */
function pieceName(p, where) {
  const n = { hill: 'hill', tree: 'lone tree', water: 'water' }[p.kind] || p.kind; if (!where) return 'the ' + n;
  const cx = p.parts.reduce((s, o) => s + (o.x0 + o.x1) / 2, 0) / p.parts.length, cz = p.parts.reduce((s, o) => s + (o.z0 + o.z1) / 2, 0) / p.parts.length;
  const ns = cz < -5 ? 'north' : cz > 5 ? 'south' : '', we = cx < -5 ? 'west' : cx > 5 ? 'east' : '';
  return `the ${n} in the ${ns && we ? ns + '-' + we : ns || we || 'middle'}`;
}
/* the army whose treasure is still to be hidden; the opponent hides it */
const treasureDue = () => ['good', 'evil'].find(s => G.sides[s].key === 'EE' && G.sides[s].treasure == null && spoilsPieces().length) || null;
/* the piece of terrain at or within 1" of this spot */
const pieceAt = (x, z) => spoilsPieces().map(p => ({ p, d: pieceGap(p, x, z, 0) })).filter(o => o.d <= 1).sort((a, b) => a.d - b.d).map(o => o.p)[0] || null;
function hideTreasure(side, id) {
  G.sides[side].treasure = id; G.ver++;
  log(`Spoils of War: ${SIDE[other(side)].naam} has secretly hidden a treasure in a piece of terrain.`, other(side));
}
/* the NPC, or a battle in which nobody was asked: any piece, so that there is nothing to guess */
function autoTreasure() { for (let s = treasureDue(); s; s = treasureDue()) hideTreasure(s, Math.floor(Math.random() * spoilsPieces().length)); }
async function depHide(x, z) {
  const D = G.dep, side = treasureDue(); if (!D || D.stage !== 'treasure' || !side || D.asking) return;
  const p = pieceAt(x, z); if (!p) return flash('Click a piece of terrain: a wood, a hill, ruins, a wall or a rock.');
  const g0 = G; D.asking = 1;
  const r = await ask(`<h3>Spoils of War</h3><p>Hide the treasure in <b>${pieceName(p, 1)}</b>? Do not let the other player see your choice.</p><div class="btnrow"><button class="seal" data-v="y">Hide it here</button><button data-v="n">Choose another place</button></div>`, D.who);
  if (G !== g0 || G.phase !== 'deploy') return; D.asking = 0;
  if (r.v === 'y') { hideTreasure(side, p.id); clearG(prevG); depContinue(); } else refresh();
}
/* the pieces that this model may search now: it touches them, nobody has searched them yet, and it is not Engaged in Combat */
function searchable(m) {
  const sd = G.sides[m.side]; if (sd.key !== 'EE' || armyOf(m) !== 'EE' || sd.treasure == null || sd.spoils || m.st.searched || !inActivation(m) || engaged(m)) return [];
  return spoilsPieces().filter(p => !(sd.searched || []).includes(p.id) && pieceGap(p, m.x, m.z, m.r) <= TOUCH_T);
}
async function searchTerrain(m, id) {
  const p = searchable(m).find(o => o.id === id), sd = G.sides[m.side]; if (!p) return false;
  if (!m.st.act && !await beginActivation(m)) return false;
  if (!searchable(m).includes(p)) return false;
  m.st.searched = 1; finishActivation(m); undo.length = 0; G.ver++;
  if (sd.treasure !== id) { (sd.searched = sd.searched || []).push(id); log(`Spoils of War: ${nm(m)} searches ${pieceName(p, 1)} and finds nothing.`, m.side); refresh(); return true; }
  sd.spoils = 1; m.leftWith = 1; m.alive = 0; m.reserve = 1; if (sel === m.id) sel = null;   // reserve: neither a casualty nor on the table
  G.powers = G.powers.filter(q => q.caster !== m.id); visLeave(m);
  log(`Spoils of War: ${nm(m)} finds the treasure in ${pieceName(p, 1)} and leaves to bring it home!`, m.side); refresh(); return true;
}
function visLeave(m) { artDeath(m, null); const g = objs[m.id]; if (g) g.visible = false; m.x = 1000 + m.id * 3; m.z = 1000; }
/* Spoils of War: 2 Victory Points more, never above 20 */
function spoilsVP(vp, rows) {
  for (const s of ['good', 'evil']) if (G.sides[s].spoils) { const n = Math.min(2, 20 - vp[s]); if (n > 0) { vp[s] += n; rows[s].push(['Spoils of War: the treasure was found', n]); } }
}
/* ================= Moria, Dragons of the North, Desolator of the North ================= */
/* Protect the Nest: one Nest Marker for each Cave Drake, placed by its player (here during deployment) anywhere on the table */
function placeNests() {
  for (const d of G.models.filter(m => flag(m, 'nest'))) {
    const sg = edgeSg(d.side), r = .5;
    for (let k = 0; k < 60; k++) {
      const a = (k % 12) / 12 * Math.PI * 2, dd = d.r + 3 + Math.floor(k / 12) * .8, x = d.x + Math.sin(a) * dd * .6, z = d.z - sg * dd + Math.cos(a) * dd * .3;
      if (Math.abs(x) > HALF - r || Math.abs(z) > HALF - r || terrainBlock(x, z, r)) continue;
      if (G.models.some(o => Math.hypot(o.x - x, o.z - z) < o.r + r + .05) || G.props.some(p => Math.hypot(p.x - x, p.z - z) < p.r + r + .05)) continue;
      G.props.push({ id: 500 + G.props.length, kind: 'nest', owner: d.side, x, z, r }); break;
    }
  }
}
function moveNest(o, x, z) {
  if (Math.abs(x) > HALF - o.r || Math.abs(z) > HALF - o.r || terrainBlock(x, z, o.r)) { refresh(); return flash('There is no room for the Nest there.'); }
  if (G.models.some(m => m.alive && Math.hypot(m.x - x, m.z - z) < m.r + o.r + .02)) { refresh(); return flash('The Nest cannot go under a model.'); }
  o.x = x; o.z = z; G.ver++; refresh(); flash('The Nest is set down.');
}
/* "I will not part with a single coin!": after deployment Smaug's enemy hands out three Gold Markers */
const goldOf = m => liveProps().find(o => o.kind === 'gold' && o.carrier === m.id);
const smaugSide = () => ['good', 'evil'].find(s => G.sides[s] && G.sides[s].key === 'DS');
async function goldSetup() {
  const ds = smaugSide(); if (!ds || G.goldDone) return;
  G.goldDone = 1;
  const foe = other(ds), pool = mustered(foe), n = Math.min(3, pool.length); if (!n) return;
  let ids;
  if (isAI(foe)) ids = window.AI && AI.goldBearers ? AI.goldBearers(pool, n) : pool.slice(0, n).map(m => m.id);
  else {
    for (;;) {
      const r = await ask(`<h3>“I will not part with a single coin!”</h3><p>Give a Gold Marker to ${n} different model${n > 1 ? 's' : ''} of your army. Smaug must charge a model carrying gold whenever he can, and he reclaims the gold by slaying its bearer in Combat. If any gold is still carried by your models at the end, you score 2 Victory Points; if Smaug reclaims all three, he scores 2.</p>
        <div class="choice">${pool.map((m, i) => `<label><input type="checkbox" name="g${m.id}"${i < n ? ' checked' : ''}> <span>${esc(nm(m))}</span></label>`).join('')}</div>
        <div class="btnrow"><button class="seal" data-v="ok">Hand out the gold</button></div>`, foe);
      ids = pool.filter(m => r.vals['g' + m.id]).map(m => m.id);
      if (ids.length === n) break;
      flash(`Choose exactly ${n} models.`);
    }
  }
  for (const id of ids.slice(0, n)) { const m = G.models[id]; G.props.push({ id: 600 + G.props.length, kind: 'gold', owner: foe, carrier: m.id, x: m.x, z: m.z, r: .5 }); }
  G.sides[ds].goldBack = 0;
  log(`Gold Markers are given to ${ids.map(i => nm(G.models[i])).join(', ')}.`, foe);
  G.ver++; refresh();
}
/* a bearer slain in Combat by Smaug in base contact gives the gold back to him; slain any other way, the gold drops where he stood */
function goldDeath(t, src) {
  const o = goldOf(t); if (!o) return;
  if (src && flag(src, 'smaug') && G.phase === 'fight' && touching(src, t)) return reclaimGold(o, src);
  o.carrier = null; o.x = t.x; o.z = t.z; G.ver++;
  log(`${nm(t)} drops a Gold Marker.`, t.side);
}
function reclaimGold(o, sm) {
  o.carrier = null; o.gone = 1; o.reclaimed = 1; G.sides[sm.side].goldBack = (G.sides[sm.side].goldBack || 0) + 1; G.ver++;
  log(`${nm(sm)} reclaims his gold (${G.sides[sm.side].goldBack} of 3).`, sm.side);
}
/* a model moving into base contact with a dropped Gold Marker picks it up (Cavalry must dismount, so cannot); Smaug reclaims it */
function goldPickup(m, pts) {
  if (!m.alive || m.st.ringDrag) return;
  for (const o of liveProps().filter(o => o.kind === 'gold' && o.carrier == null)) {
    const near = (x, z) => Math.hypot(x - o.x, z - o.z) - o.r - m.r <= .12;
    let hit = near(m.x, m.z);
    for (let i = 1; !hit && pts && i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .2)); for (let k = 0; k <= n && !hit; k++) hit = near(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n); }
    if (!hit) continue;
    if (flag(m, 'smaug')) { reclaimGold(o, m); continue; }
    if (m.side !== o.owner || isCav(m) || goldOf(m)) continue;
    o.carrier = m.id; G.ver++; log(`${nm(m)} picks up a Gold Marker.`, m.side);
  }
}
/* Lust for Gold: when Smaug moves he must charge a model carrying gold if he can */
const lustWhy = (m, l) => flag(m, 'precious') ? `The Precious: ${nm(m)} must charge ${l.map(nm).join(' or ')}, who has the One Ring.` : `Lust for Gold: ${nm(m)} must charge ${l.map(nm).join(' or ')}, who carr${l.length > 1 ? 'y' : 'ies'} his gold.`;
function lustTargets(m) {
  if (cried(m) || justCame(m)) return [];
  if (flag(m, 'precious')) return m.prone || engaged(m) || m.ringOn && m.st.ringDrag ? [] : alive(other(m.side)).filter(e => e.gear.ring && !touching(m, e) && !e.ringOn && seesToCharge(m, e) && chargeSpot(m, e));   // The Precious (Gollum): the enemy Ringbearer
  if (!flag(m, 'smaug') || G.sides[m.side].key !== 'DS') return [];
  return liveProps().filter(o => o.kind === 'gold' && o.carrier != null).map(o => G.models[o.carrier])
    .filter(e => e && e.alive && e.side !== m.side && !touching(m, e) && !e.ringOn && canSee(m, e) && chargeSpot(m, e));
}
function goldVP(vp, rows) {
  const add = (s, n, t) => { n = Math.min(n, 20 - vp[s]); if (n > 0) { vp[s] += n; rows[s].push([t, n]); } };
  const ds = smaugSide();
  if (ds && G.goldDone) {
    const gold = (G.props || []).filter(o => o.kind === 'gold');
    if (gold.length && gold.every(o => o.reclaimed)) add(ds, 2, 'Smaug reclaimed all his gold');
    if (gold.some(o => !o.gone && o.carrier != null && (G.models[o.carrier].alive || G.models[o.carrier].reserve))) add(other(ds), 2, 'still carrying Smaug’s gold');
  }
  for (const s of ['good', 'evil']) if (G.sides[s].key === 'DN') { const rich = G.models.filter(m => m.side === s && m.alive && (m.gold || 0) >= 6).length; if (rich) add(s, rich, `${rich} model${rich > 1 ? 's' : ''} with 6 or more gold`); }
}
/* Durbûrz's Will: once per game, at the start of his Activation, instead of moving */
const canWill = m => !!(G && m.alive && flag(m, 'durburz') && G.sides[m.side].key === 'MO' && !G.sides[m.side].will && G.phase === 'move' && m.side === G.active && !m.st.act && !canActivate(m));
async function durburzWill(m) {
  if (!canWill(m)) return;
  if (!await beginActivation(m)) return;
  G.sides[m.side].will = 1; G.fx.durburz = m.side; m.st.moved = .001; m.st.noMove = 1;
  log(`Durbûrz’s Will: ${nm(m)} stays where he is and drives his Goblins on: +2 Move for every Moria Goblin this turn, and those within 6″ of him fear no Terror when they charge.`, m.side);
  G.ver++; finishActivation(m); afterAction();
}
/* Callous Leadership: once per game, at the start of a Fight Phase */
async function callousLeadership() {
  for (const s of ['good', 'evil']) {
    const d = alive(s).find(m => flag(m, 'callous')); if (!d || G.sides[s].callous) continue;
    const near = alive(s).filter(o => kwHas(o, 'Goblin') && (o === d || edge(o, d) <= 6));
    if (!G.fights.some(f => f[s].some(i => near.includes(G.models[i])) || f.sup[s].some(i => near.includes(G.models[i])))) continue;
    let use;
    if (isAI(s)) use = window.AI && AI.callous ? AI.callous(d, near) : false;
    else use = (await ask(`<h3>Callous Leadership</h3><p>Once per game: friendly Goblins within 6″ of ${esc(nm(d).split(',')[0])} gain +1 To Wound with their Strikes until the End Phase, but every other Goblin among them that loses its Duel rolls a D6 after the Strikes and suffers a Wound on a 1.</p>
      <div class="btnrow"><button class="seal" data-v="y">Use it now</button><button data-v="n">Not this turn</button></div>`, s)).v === 'y';
    if (!use) continue;
    G.sides[s].callous = 1;
    for (const o of near) { o.fx.callous = 1; if (o !== d) o.fx.callousRisk = 1; }
    log(`Callous Leadership: ${nm(d)} drives ${near.length} Goblin${near.length > 1 ? 's' : ''} on with the whip: +1 To Wound this turn.`, s);
    G.ver++;
  }
}
/* In Defence of the King (Húrin, Minas Tirith): within 3" of a Gondor General, Húrin passes his Courage Tests and re-rolls a natural 1 To Wound */
const hurinGuarded = m => { if (m.uid !== 'hurin' || !m.alive) return false; const gen = G.models[G.sides[m.side].general]; return !!gen && gen.alive && kwHas(gen, 'Gondor') && edge(m, gen) <= 3 + 1e-6; };
/* Boldest of the Bold (Cirion, Minas Tirith): against Blades of the Dead he treats his Courage as 4 rather than 6 */
const bolCourage = m => flag(m, 'boldest') ? Math.min(S(m).c, 4) : S(m).c;
/* Resolute Fighter (Ingold, Minas Tirith): Ingold and friendly Gondor Warriors within 3" of him do not Back Away when they lose a Duel */
function resoluteFighter(l) {
  if (!l.alive || G.sides[l.side].key !== 'MT') return false;
  const ing = alive(l.side).find(o => o.uid === 'ingold');
  if (!ing || edge(ing, l) > 3 + 1e-6) return false;
  return l === ing || (!isHero(l) && kwHas(l, 'Gondor'));
}
/* ================= Thorin's Company ================= */
const COMPANY = 'Thorin’s Company';
const isCompany = m => kwHas(m, COMPANY);
/* whom a rule of a Dwarf is for: Thorin's Company, or the word that his flag holds (the Champions of Erebor: 'Erebor') */
const circleOf = (holder, f) => { const v = flag(holder, f); return typeof v === 'string' ? v : COMPANY; };
/* Family Ties (`familyTies` in the ARMY entry): the living Heroes of the same family within 3" */
const family = m => {
  if (!G || !G.sides || !(ARMY[armyOf(m)] || {}).familyTies) return [];
  const ids = FAMILIES.find(f => f.includes(m.uid));
  return ids ? alive(m.side).filter(o => o !== m && ids.includes(o.uid) && !hiddenM(o) && edge(o, m) <= 3 + 1e-6) : [];
};
const ownPts = (m, k) => (m[k] || 0) + (k === 'M' ? m.freeM || 0 : k === 'W' ? m.freeW || 0 : 0);
const familyPts = (m, k) => family(m).reduce((n, o) => n + ownPts(o, k), 0);
/* whose point is spent: his own first, then that of the relative who has the most; m.kinFirst (a button on his card) turns this round */
function familyPayer(m, k) {
  const rel = family(m).filter(o => ownPts(o, k) > 0).sort((a, b) => ownPts(b, k) - ownPts(a, k))[0];
  return rel && (m.kinFirst || ownPts(m, k) < 1) ? rel : m;
}
const PT = { M: 'Might', W: 'Will', F: 'Fate' };
const familyLog = (m, p, k) => { if (p !== m) log(`Family Ties: ${nm(m)} spends a ${PT[k]} Point of ${nm(p)}.`, m.side); };
const fateOf = m => (m.F || 0) + familyPts(m, 'F') + mountPts(m, 'F');
function spendFate(m) { if (m.F < 1 && mountPts(m, 'F')) { m.mount.F--; hurt(m); log(`${nm(m)} spends a Fate Point of ${MOUNTS[m.mount.key].naam}.`, m.side); return; } const p = familyPayer(m, 'F'); p.F--; hurt(m); familyLog(m, p, 'F'); }
/* March to the Lonely Mountain: an army of only Thorin's Company models may pay a Heroic March with Will */
const marchWill = (m, h) => h === 'Heroic March' && armyOf(m) === 'TC' && kwHas(m, 'Dwarf') && G.models.every(o => o.side !== m.side || isCompany(o)) && will(m) >= heroicCost(m, h);
async function payMarch(m, h) {
  if (!marchWill(m, h)) return false;
  const n = heroicCost(m, h), own = U(m).heroics.includes(h) && might(m) >= n; if (!n) return false;
  if (own && !isAI(m.side) && (await ask(`<h3>March to the Lonely Mountain</h3><p>${esc(nm(m))} declares a Heroic March. Pay with Will (${will(m)} left) instead of Might (${might(m)} left)?</p><div class="btnrow"><button class="seal" data-v="y">Spend Will</button><button data-v="n">Spend Might</button></div>`, m.side)).v !== 'y') return false;
  spendWill(m, n); log(`${nm(m)} declares ${h}, paid with Will (March to the Lonely Mountain).`, m.side);
  return true;
}
/* "We're making a long-term deposit": one Objective Marker, chosen at the beginning of the game */
async function longTermDeposit() {
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s]; if (sd.key !== 'TC' || sd.deposit != null) continue;
    const list = (G.obj || []).filter(o => !o.gone && (o.kind === 'obj' || o.kind === 'supply')); if (!list.length) continue;
    const ds = alive(s), far = o => ds.reduce((n, m) => n + Math.hypot(m.x - o.x, m.z - o.z), 0);
    const mine = list.slice().sort((a, b) => far(a) - far(b));
    let o = mine[0];
    if (!isAI(s)) {
      const where = p => `${fmt(Math.hypot(p.x, p.z))} from the centre, ${p.x < -2 ? 'left' : p.x > 2 ? 'right' : 'middle'}${ds.length ? `, ${fmt(Math.min(...ds.map(m => Math.hypot(m.x - p.x, m.z - p.z) - m.r - p.r)))} from your nearest model` : ''}`;
      const r = await ask(`<h3>“We’re making a long-term deposit”</h3><p>Choose one Objective Marker. Friendly Dwarves ${rangeWords()} it count as 2 models.</p><div class="btnrow col">${mine.map((p, i) => `<button ${i ? '' : 'class="seal"'} data-v="${p.id}">${p.kind === 'supply' ? 'Supplies' : 'Objective'} · ${where(p)}</button>`).join('')}</div>`, s);
      o = mine.find(p => p.id === +r.v) || o;
    }
    sd.deposit = o.id; G.ver++; log('“We’re making a long-term deposit”: the Dwarves bury their gold at one Objective Marker. Those within range of it have Dominant (2).', s);
  }
}
const atDeposit = m => { const sd = G.sides[m.side]; if (sd.deposit == null || sd.key !== 'TC' || !kwHas(m, 'Dwarf')) return false; const o = (G.obj || []).find(p => p.id === sd.deposit); return !!o && Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= objRange() + 1e-6; };
/* Combat Synergy (Kili and Fili): at the start of a phase, within 1" of each other, they may swap places; this is not a Move */
async function combatSynergy(phase) {
  for (const s of ['good', 'evil']) {
    const a = alive(s).find(m => flag(m, 'synergy') && !hiddenM(m)), b = a && alive(s).find(m => m.uid === flag(a, 'synergy') && !hiddenM(m));
    if (!b || edge(a, b) > 1 + 1e-6) continue;
    const useful = engaged(a) !== engaged(b);
    let go;
    if (isAI(s)) go = a.syn !== G.turn && (phase !== 'fight' || engaged(a) || engaged(b));   // the re-rolls cost nothing, and the two have the same profile
    else {
      if (a.syn === G.turn && !useful) continue;   // the re-rolls are won already, and changing places does nothing
      go = (await ask(`<h3>Combat Synergy</h3><p>${esc(nm(a))} and ${esc(nm(b))} are within 1″ of each other. Shall they swap places? This does not count as Moving.${a.syn === G.turn ? '' : ' Each of them may then re-roll one D6 of a Duel Roll this turn.'}</p><div class="btnrow"><button class="seal" data-v="y">Swap places</button><button data-v="n">Stay</button></div>`, s)).v === 'y';
    }
    if (!go) continue;
    swapPlaces(a, b); a.syn = b.syn = G.turn;
    log(`Combat Synergy: ${nm(a)} and ${nm(b)} swap places.`, s); refresh();
  }
}
function swapPlaces(a, b) {
  const p = [a.x, a.z, a.rot], q = [b.x, b.z, b.rot];
  [a.x, a.z, a.rot] = q; [b.x, b.z, b.rot] = p;
  const sw = i => i === a.id ? b.id : i === b.id ? a.id : i;
  for (const L of G.links || []) { L.a = sw(L.a); L.d = sw(L.d); }   // a fight over a Barrier or in a doorway belongs to the place
  snap(a); snap(b); snapRot(a); snapRot(b); undo.length = 0; G.ver++;
}
/* the re-rolls in the Duel: A Good Sort (Dori: every 1), Combat Synergy (one D6 each) and Reading the Portents (Oin spends Will).
   A dice is never re-rolled twice. */
async function companyRerolls(D, ms) {
  const re = (d, why, side) => {
    const old = d.v, nat = d6(); d.nat = nat; d.rr = 1; d.v = nat === 6 && D.use2h[d.mid] ? 6 : Math.max(1, nat - d.pen);
    D.notes.push(`${why}: ${nm(G.models[d.mid])} re-rolls a ${old} → ${d.v}.`); log(`${why}: ${nm(G.models[d.mid])} re-rolls a Duel dice (${old} → ${d.v}).`, side);
  };
  for (const side of ['good', 'evil']) {
    const lowest = f => { const l = D.dice[side].filter(d => !d.rr && !d.seb && d.v < 6 && !doomStop(d) && f(G.models[d.mid])); return l.length ? l.reduce((a, b) => a.v <= b.v ? a : b) : null; };
    for (const d of D.dice[side]) if (d.nat === 1 && !d.rr && goodSort(G.models[d.mid]) && !doomStop(d)) re(d, 'A Good Sort', side);
    for (const h of alive(side).filter(m => m.syn === G.turn && m.synDuel !== G.turn && !m.fx.transfix)) {
      if (leader(D) === side) break;
      const low = lowest(m => m === h); if (!low) continue;
      if (!isAI(side) && (await ask(`<h3>Combat Synergy</h3><p>${esc(SIDE[side].naam)}’s best dice is <b>${best(D, side)}</b> against <b>${best(D, other(side))}</b>. Shall ${esc(nm(h))} re-roll his ${low.v}? He may do so once this turn.</p><div class="btnrow"><button class="seal" data-v="y">Re-roll the ${low.v}</button><button data-v="n">Keep it</button></div>`, side)).v !== 'y') continue;
      h.synDuel = G.turn; re(low, 'Combat Synergy', side);
    }
    for (const b of ms(side).filter(m => flag(m, 'downHere') && !m.fx.transfix && downHere(m) === 2)) {
      if (leader(D) === side) break;
      const low = lowest(m => m === b); if (low) re(low, 'Da! Down Here!', side);
    }
    const oin = alive(side).find(m => flag(m, 'portents') && !m.fx.transfix && !hiddenM(m));
    while (oin && will(oin) > 0 && leader(D) !== side) {
      const low = lowest(m => isHero(m) && kwHas(m, circleOf(oin, 'portents')) && edge(m, oin) <= 6 + 1e-6); if (!low) break;
      if (isAI(side)) { if (low.v > 3 || best(D, other(side)) >= 6 && topF(D, side) < topF(D, other(side))) break; }   // against a 6 of a better fighter no dice helps
      else if ((await ask(`<h3>Reading the Portents</h3><p>${esc(SIDE[side].naam)}’s best dice is <b>${best(D, side)}</b> against <b>${best(D, other(side))}</b>. Shall ${esc(nm(oin))} spend a Will Point (${will(oin)} left) so that ${esc(nm(G.models[low.mid]))} re-rolls a ${low.v}?</p><div class="btnrow"><button class="seal" data-v="y">Re-roll the ${low.v}</button><button data-v="n">No</button></div>`, side)).v !== 'y') break;
      spendWill(oin, 1); re(low, 'Reading the Portents', side);
    }
  }
}
/* A Good Sort: Dori within 3" of Ori or Nori */
const goodSort = m => !!flag(m, 'goodSort') && !!G && !!G.models && alive(m.side).some(o => ['ori', 'nori', 'ori_ch', 'nori_ch'].includes(o.uid) && !hiddenM(o) && edge(o, m) <= 3 + 1e-6);
/* "Loyalty, honour, a willing heart" (Thorin): the Company within 6" of him re-rolls a natural 1 To Wound in Strikes */
const willingHeart = m => isCompany(m) && alive(m.side).some(o => flag(o, 'willingHeart') && !hiddenM(o) && edge(o, m) <= 6 + 1e-6);
/* Embedded Axe (Bifur): one Strength 4 Strike instead of his Strikes; a Wound frees the axe */
async function headbutt(w, t, groups, notes) {
  const lost = t.lost || 0;
  await woundRoll({ src: w, str: 4, tgt: t, part: isCav(t) ? easier(4, t) : 'rider', strike: 1, groups, label: `Embedded Axe: ${nm(w)} → ${nm(t)}` });
  notes.push(`${nm(w)} headbutts ${nm(t)} instead of making Strikes (Embedded Axe).`);
  if (!w.axeFree && (t.lost || 0) > lost) { w.axeFree = 1; notes.push('The axe-blade is free from his skull!'); log(`Embedded Axe: the axe-blade is free from ${nm(w)}’s skull. From now on he may win a free Heroic Move.`, w.side); }
}
/* the axe is free: an Intelligence Test at the start of each Move Phase for a free Heroic Move */
async function freedAxe() {
  for (const m of alive().filter(m => m.axeFree && !engaged(m) && !m.fx.transfix && !m.st.knocked && !hiddenM(m))) {
    const groups = []; await intGate(m, groups); const ok = intTest(m, groups); tray('Embedded Axe', groups);
    if (ok) m.st.freeMove = 1;
    log(`Embedded Axe: ${nm(m)} ${ok ? 'may declare a Heroic Move for free this turn' : 'fails his Intelligence Test'}.`, m.side);
  }
}
/* Hearing Trumpet (Oin): he answers an enemy Heroic Action within 6" with the same one, for free, on a 5+; on a 1 he loses a Will Point or cannot Move */
async function hearingTrumpet(dec, phase, groups, free) {
  for (const o of alive().filter(m => flag(m, 'hearingTrumpet') && !hiddenM(m) && !m.fx.transfix && !m.st.knocked && !m.paralysed)) for (const [id, h] of Object.entries(dec)) {
    if (dec[o.id]) break;
    const e = G.models[id]; if (e.side === o.side || !isHero(e) || edge(e, o) > 6 || !canDeclare(o, h, phase, 1)) continue;
    const go = isAI(o.side) ? h !== 'Heroic Accuracy' && h !== 'Heroic Channelling' && will(o) > 0 && (phase === 'fight' || will(o) > 1)
      : (await ask(`<h3>Hearing Trumpet</h3><p>${esc(nm(e))} declares a ${h} within 6″ of ${esc(nm(o))}. Roll a D6? On a <b>5+</b> he declares a ${h} too, for free. On a natural 1 he ${o.W > 0 ? 'loses a Will Point' : 'cannot Move this turn'}.</p><div class="btnrow"><button class="seal" data-v="y">Listen</button><button data-v="n">No</button></div>`, o.side)).v === 'y';
    if (!go) continue;
    await rollGate(null, o.side, 'Hearing Trumpet', { text: `${nm(o)} answers the ${h} of ${nm(e)}`, need: 5 });
    const r = d6(), ok = r >= 5;
    groups.push({ label: `Hearing Trumpet: ${nm(o)} answers ${nm(e)} (5+)`, side: o.side, dice: [r], ok, res: ok ? `${h}, free` : r === 1 ? 'he misheard' : 'nothing' });
    if (ok) { dec[o.id] = h; free.add(o.id); log(`Hearing Trumpet: ${nm(o)} hears ${nm(e)} and declares a ${h} too, for free.`, o.side); }
    else if (r === 1) { if (o.W > 0) { o.W--; log(`Hearing Trumpet: ${nm(o)} mishears and loses a Will Point.`, o.side); } else { o.st.stunned = 1; log(`Hearing Trumpet: ${nm(o)} must fix his trumpet and cannot Move this turn.`, o.side); } }
  }
}
/* Healing Herbs (Oin) and Raising Spirits (Bombur): once per turn during his Activation. The Activation counts as going on until another model acts. */
const inActivation = m => G.phase === 'move' && m.alive && m.side === G.active && !m.fx.transfix && (G.cur === m.id || !canActivate(m, true) || (m.st.act === 2 && G.lastAct === m.id && G.cur == null && !m.st.knocked));
const herbTargets = m => !flag(m, 'healingHerbs') || m.st.herbs || !inActivation(m) ? [] : alive(m.side).filter(o => isHero(o) && kwHas(o, circleOf(m, 'healingHerbs')) && !flag(o, 'chariot') && o.w < o.wMax && (o === m || touching(o, m)));
const spiritTargets = m => !flag(m, 'raisingSpirits') || m.st.spirits || !inActivation(m) ? [] : alive(m.side).filter(o => isHero(o) && kwHas(o, circleOf(m, 'raisingSpirits')) && o.W < (U(o).mwf || [0, 0])[1] && edge(o, m) <= 3 + 1e-6);
async function companyCare(m, kind) {
  const herbs = kind === 'herbs', list = herbs ? herbTargets(m) : spiritTargets(m); if (!list.length) return;
  const title = herbs ? 'Healing Herbs' : 'Raising Spirits';
  let t = list.slice().sort((a, b) => herbs ? (b.wMax - b.w) - (a.wMax - a.w) || U(b).pts - U(a).pts : a.W - b.W || U(b).pts - U(a).pts)[0];
  if (!isAI(m.side)) {
    const r = await ask(`<h3>${title}</h3><p>${esc(nm(m))}: which friend regains a ${herbs ? 'Wound' : 'Will Point'} on a 4+?</p><div class="btnrow col">${list.map(o => `<button data-v="${o.id}">${esc(nm(o))} · ${herbs ? `${o.w} of ${o.wMax} Wounds` : `${o.W} of ${U(o).mwf[1]} Will`}</button>`).join('')}<button class="seal" data-v="n">Not now</button></div>`, m.side);
    if (r.v === 'n') return; t = G.models[+r.v];
  }
  if (!t) return;
  if (!m.st.act && !await beginActivation(m)) return;
  await rollGate(null, m.side, title, { text: nm(t), need: 4 });
  const r = d6(), ok = r >= 4; if (herbs) m.st.herbs = 1; else m.st.spirits = 1;
  if (ok) { if (herbs) t.w++; else t.W++; }
  undo.length = 0; G.ver++;
  tray(title, [{ label: `${title}: ${nm(t)} (4+)`, side: m.side, dice: [r], ok, res: ok ? `regains a ${herbs ? 'Wound' : 'Will Point'}` : 'nothing' }]);
  log(`${title}: ${nm(t)} ${ok ? `regains a ${herbs ? 'Wound' : 'Will Point'}` : 'is not helped'} (rolled ${r}).`, m.side);
  refresh();
}
/* the NPC uses both before its side ends its Activations */
async function npcCare() {
  if (!isAI(G.active)) return;
  for (const m of alive(G.active).filter(o => flag(o, 'moneybags') && !engaged(o) && o.st.act === 2)) {
    const last = G.lastAct; if (G.cur == null) G.lastAct = m.id;
    if (coinTarget(m) && (!window.AI || !AI.masterCoin || AI.masterCoin(m, coinTarget(m)))) await masterCoin(m); G.lastAct = last;
  }
  for (const m of alive(G.active)) for (const k of ['herbs', 'spirits']) {
    if (!(k === 'herbs' ? flag(m, 'healingHerbs') : flag(m, 'raisingSpirits')) || engaged(m)) continue;
    const act = m.st.act, last = G.lastAct, cur = G.cur;
    if (act === 2 && (m.st.herbs || m.st.spirits || m.st.moved || m.st.charged)) { G.lastAct = m.id; G.cur = null; }
    await companyCare(m, k); G.lastAct = last; if (G.cur !== m.id) G.cur = cur;
  }
}
/* Chronicler (Ori): a friend within 6" and sight of Ori, a Dwarf of the Company or an Erebor Hero, who slays an enemy Hero or Monster regains a point */
async function chronicler(src, t) {
  if (src.side === t.side || !(isHero(t) || isMonster(t))) return;
  const ori = alive(src.side).find(o => flag(o, 'chronicler') && !hiddenM(o)), circle = ori && circleOf(ori, 'chronicler');
  if (!ori || !kwHas(src, circle) || (circle !== COMPANY && !isHero(src))) return;
  const near = o => o === ori || (edge(o, ori) <= 6 + 1e-6 && canSee(ori, o)), gone = o => { const b = U(o).mwf || [0, 0, 0]; return ['M', 'W', 'F'].filter((k, i) => o[k] < b[i]); };
  if (!near(src)) return;
  let who = src;
  if (!isHero(src) || !gone(src).length) {
    const l = alive(src.side).filter(o => o !== src && isHero(o) && kwHas(o, circle) && near(o) && gone(o).length); if (!l.length) return;
    who = isAI(src.side) ? l.sort((a, b) => U(b).pts - U(a).pts)[0] : G.models[+(await ask(`<h3>Chronicler</h3><p>${esc(nm(ori))} writes down the deed of ${esc(nm(src))}, who has lost nothing himself. Who regains a point?</p><div class="btnrow col">${whoBtns(l)}</div>`, src.side)).v] || l[0];
  }
  const ks = gone(who); let k = ks[0];
  if (ks.length > 1 && !isAI(src.side)) { const r = await ask(`<h3>Chronicler</h3><p>${esc(nm(ori))} writes down the deed of ${esc(nm(src))}. Which point does ${esc(nm(who))} regain?</p><div class="btnrow">${ks.map((x, i) => `<button ${i ? '' : 'class="seal"'} data-v="${x}">${PT[x]} (${who[x]} left)</button>`).join('')}</div>`, src.side); if (ks.includes(r.v)) k = r.v; }
  who[k]++; G.ver++; log(`Chronicler: ${nm(who)} regains a ${PT[k]} Point.`, src.side);
}
/* Steadfast (Bofur): a friendly Hero of the Company within 3" that is affected by an enemy Magical Power or special rule ignores it on a 3+ */
const steadfastBy = t => t && t.alive && isHero(t) ? alive(t.side).find(o => flag(o, 'steadfast') && kwHas(t, circleOf(o, 'steadfast')) && !hiddenM(o) && edge(o, t) <= 3 + 1e-6) : null;
async function steadfast(t, why, groups) {
  const b = steadfastBy(t); if (!b) return false;
  await rollGate(null, t.side, 'Steadfast', { text: `${nm(t)} ignores ${why}`, need: 3 });
  const r = d6(), ok = r >= 3, g = { label: `Steadfast: ${nm(t)} against ${why} (3+)`, side: t.side, dice: [r], ok, res: ok ? 'ignored' : 'affected' };
  if (groups) groups.push(g); else tray('Steadfast', [g]);
  log(`Steadfast: ${nm(t)} ${ok ? 'ignores' : 'does not shake off'} ${why} (rolled ${r}).`, t.side);
  return ok;
}
/* ================= Assault on Ravenhill ================= */
/* Orcrist: at the start of a Fight Phase Legolas may throw it to Thorin, within 6" of him and Engaged in Combat, who carries it from then on */
async function throwOrcrist() {
  for (const s of ['good', 'evil']) if (G.sides[s].key === 'AR') {
    const l = alive(s).find(m => m.uid === 'legolas_mw' && m.gear.orcrist), t = alive(s).find(m => m.uid === 'thorin_king' && !m.gear.orcrist);
    if (!l || !t || !engaged(t) || edge(l, t) > 6 + 1e-6) continue;
    const go = isAI(s) ? !window.AI || !AI.throwOrcrist || AI.throwOrcrist(l, t)
      : (await ask(`<h3>Orcrist</h3><p>${esc(nm(t))} is in Combat within 6″ of Legolas. Shall Legolas throw Orcrist to him? Thorin carries it for the rest of the battle; Legolas keeps his daggers and his bow.</p><div class="btnrow"><button class="seal" data-v="y">Throw Orcrist to Thorin</button><button data-v="n">Legolas keeps it</button></div>`, s)).v === 'y';
    if (!go) continue;
    delete l.gear.orcrist; t.gear.orcrist = 1; G.ver++;
    log('Legolas throws Orcrist to Thorin, who carries it from now on.', s); refresh();
  }
}
/* The King's Protector: Thorin is Engaged in Combat within 6" of Dwalin. Dwalin's Heroic Combat is free, and if it succeeds he must go to Thorin. Returns Thorin */
function kingsProtector(m) {
  if (m.uid !== 'dwalin_ch' || armyOf(m) !== 'AR') return null;
  return alive(m.side).find(o => o.uid === 'thorin_king' && engaged(o) && edge(o, m) <= 6 + 1e-6) || null;
}
/* Blade Mistress (Tauriel) and Knife Fighter (Mirkwood Rangers; at most 3): while the model is outnumbered, one more Attack for each enemy it is Engaged with after
   the first. m.st.blades holds the bonus from the start of the Combat until its end, also when one of those enemies falls.
   st.noKnives: an Elf of Rangers of Mirkwood who chose Shielding this turn (Knife Mastery) */
const hasBlades = m => !!(flag(m, 'bladeMistress') || flag(m, 'knifeFighter'));
const moreBlades = m => {
  if (!G || G.phase !== 'fight' || !hasBlades(m) || m.st.noKnives) return 0; if (m.st.blades != null) return m.st.blades; if (!outnumbered(m)) return 0;
  const n = Math.max(0, alive(other(m.side)).filter(o => touching(o, m)).length - 1); return flag(m, 'bladeMistress') ? n : Math.min(3, n);
};
/* ---------- The Elves of Mirkwood ---------- */
/* Thranduil of the same side within r" */
const kingNear = (m, r) => !!(G && G.models && alive(m.side).some(o => o.uid === 'thranduil' && !hiddenM(o) && edge(o, m) <= r + 1e-6));
/* the army rule of Halls of Thranduil: Mirkwood Warriors within 3" of Thranduil have +1 To Wound in Strikes */
const elvesOfMirkwood = m => armyOf(m) === 'HT' && !isHero(m) && kwHas(m, 'Mirkwood') && kingNear(m, 3);
/* Elven glaive: Engaged and nobody Supports him, so he has the choice before the Duel Roll */
const glaiveFree = (m, f) => !!(m.gear.glaive && !isCav(m) && !Object.entries(f.supOf || {}).some(([i, k]) => k === m.id && G.models[i].alive && f.sup[m.side].includes(+i)));
/* Majestic Steed (Great Elk): the Strength of his Strikes in a turn in which he Charged on it */
const onElk = m => isCav(m) && !!MOUNTS[m.mount.key].majestic;
const elkStrength = (m, s) => m.st.majestic && onElk(m) ? Math.max(5, s) : s;
/* each Charge on the Elk: one Strength 4 hit on one model he Charged, on rider and Mount alike. foe: the model he chose to Charge, also: others he met at the same time.
   Returns true when nobody is left in base contact, so that he may go on with his Move */
async function elkCharge(m, foe, also) {
  if (!onElk(m)) return false;
  m.st.majestic = 1;
  const hit = [foe, ...(also || [])].filter((t, i, l) => t.alive && l.indexOf(t) === i && touching(m, t)); if (!hit.length) return false;
  const odds = t => { const n = woundNeed(4, partD(t, 'rider')); return n ? n.reduce((p, k) => p * (7 - k) / 6, 1) / Math.max(1, t.w) * U(t).pts : 0; };
  let t = hit.slice().sort((a, b) => odds(b) - odds(a))[0];
  if (hit.length > 1 && !isAI(m.side)) t = G.models[+(await ask(`<h3>Majestic Steed</h3><p>The Great Elk inflicts one Strength 4 hit on a model it Charged. Which one?</p><div class="choice">${hit.map(o => `<button data-v="${o.id}">${esc(nm(o))}</button>`).join('')}</div>`, m.side)).v] || t;
  const groups = [], horse = isCav(t) ? t.mount : null;
  await woundRoll({ src: m, str: 4, tgt: t, part: 'rider', noMight: 1, groups, label: `Great Elk S4 → ${nm(t)}` });
  if (horse && t.alive && t.mount === horse && horse.alive) await woundRoll({ src: m, str: 4, tgt: t, part: 'mount', noMight: 1, groups, label: `Great Elk S4 → ${MOUNTS[horse.key].naam}` });
  await flushThrown(groups); tray('Majestic Steed', groups); G.ver++;
  return m.alive && !engaged(m);
}
/* ---------- The Nazgûl: The Black Riders (BR) and Wraiths on Wings (WOW) ---------- */
/* Screech of the Nazgûl: at the start of his Activation, so before he Moves or Casts. Once per game for each Ringwraith, one of them each turn */
const canScreech = m => !!(G && m.alive && armyOf(m) === 'BR' && kwHas(m, 'Ringwraith') && !m.screeched && G.phase === 'move' && m.side === G.active && G.sides[m.side].screech !== G.turn
  && !m.st.cast && !m.st.moved && !m.st.walked && !m.st.stood && (G.cur === m.id ? m.st.act === 1 : !canActivate(m, true)) && screechTargets(m).length);
const screechTargets = m => alive(other(m.side)).filter(t => !canTarget(m, 'transfix', t));
function aimScreech(m) {
  if (!canScreech(m)) return flash(`${nm(m)} cannot screech now.`);
  G.pick = { caster: m.id, key: 'screech', rng: 12 }; refresh();
}
async function screech(m, t) {
  if (!canScreech(m) || canTarget(m, 'transfix', t) || !await beginActivation(m)) return false;
  busy = true; G.pick = null; undo.length = 0; m.screeched = 1; G.sides[m.side].screech = G.turn; m.st.cast = 1; G.ver++;
  const groups = [{ label: `Screech of the Nazgûl: ${nm(m)} → ${nm(t)}`, side: m.side, dice: [6], ok: true, res: 'Transfix, counts as Cast on a 6' }];
  log(`${nm(m)} lets out the Screech of the Nazgûl at ${nm(t)}.`, m.side);
  if (await resist(m, t, 6, groups, 'transfix')) log(`${nm(t)} resists the Screech.`, t.side);
  else if (!await steadfast(t, 'Screech of the Nazgûl', groups)) { t.st.powered = 1; t.fx.transfix = 1; if (G.cur === t.id) G.cur = null; log(`${nm(t)} is Transfixed.`, m.side); }
  tray('Screech of the Nazgûl', groups); busy = false; afterCast(m);
  return true;
}
/* one Strength 5 hit, on rider and Mount alike */
async function wingHit(m, t, what, groups) {
  const horse = isCav(t) ? t.mount : null;
  await woundRoll({ src: m, str: 5, tgt: t, part: 'rider', noMight: 1, groups, label: `${what} S5 → ${nm(t)}` });
  if (horse && t.alive && t.mount === horse && horse.alive) await woundRoll({ src: m, str: 5, tgt: t, part: 'mount', noMight: 1, groups, label: `${what} S5 → ${MOUNTS[horse.key].naam}` });
  await flushThrown(groups);
}
/* Full Force Charge: the first Charge of a Monster in its Activation. Returns true when it is no longer Engaged, so that it may go on */
const fullForce = m => armyOf(m) === 'WOW' && isMonster(m) && !m.st.fullForce;
async function fullForceCharge(m) {
  if (!fullForce(m)) return false;
  m.st.fullForce = 1;
  const hit = alive(other(m.side)).filter(o => touching(m, o)); if (!hit.length) return false;
  if (!isAI(m.side) && (await ask(`<h3>Full Force Charge</h3><p>${esc(nm(m))} may inflict one Strength 5 hit on each model it Charged (${esc(hit.map(nm).join(', '))}). If nobody is left standing against it, it may go on with its Activation and even Charge again.</p><div class="btnrow"><button class="seal" data-v="y">Full force</button><button data-v="n">No</button></div>`, m.side)).v !== 'y') return false;
  undo.length = 0; const groups = [];
  for (const t of hit) if (t.alive) await wingHit(m, t, 'Full Force Charge', groups);
  tray('Full Force Charge', groups); G.ver++;
  return m.alive && !engaged(m);
}
/* Strafing Attack: one enemy, not Engaged, in the straight line between where the Monster began its Move (from) and where it stands or is to stand (x, z) */
const strafer = m => armyOf(m) === 'WOW' && isMonster(m) && m.alive;
function strafeTargets(m, from, x = m.x, z = m.z) {
  if (!from) return [];
  const dx = x - from[0], dz = z - from[1], L2 = dx * dx + dz * dz; if (L2 < 1e-4) return [];
  return alive(other(m.side)).filter(o => {
    if (hiddenM(o) || o.on != null || engaged(o) || warded(o, m.side)) return false;
    const t = ((o.x - from[0]) * dx + (o.z - from[1]) * dz) / L2;
    return t > 0 && t < 1 && Math.hypot(o.x - from[0] - dx * t, o.z - from[1] - dz * t) < m.r + o.r - .02;
  });
}
/* what a Strafing Attack is worth against t: the chance to slay it, in points */
const strafeOdds = t => { const n = woundNeed(5, partD(t, 'rider')); return ((n ? n.reduce((p, k) => p * (7 - k) / 6, 1) / Math.max(1, t.w) : 0) + (t.prone ? 0 : .15)) * (U(t).pts || 5); };
async function strafe(m, from) {
  if (!strafer(m) || engaged(m)) return false;
  const foes = strafeTargets(m, from).sort((a, b) => strafeOdds(b) - strafeOdds(a)); if (!foes.length) return false;
  let t = foes[0];
  if (!isAI(m.side)) {
    const v = (await ask(`<h3>Strafing Attack</h3><p>${esc(nm(m))} flew over ${foes.length === 1 ? 'an enemy' : 'these enemies'}. One of them suffers a Strength 5 hit (Cavalry: rider and Mount) and is knocked Prone if it survives. Which one?</p><div class="btnrow col">${foes.map(o => `<button data-v="${o.id}">${esc(nm(o))}${o.prone ? ' (Prone)' : ''}</button>`).join('')}<button data-v="n">No one</button></div>`, m.side)).v;
    if (v === 'n') return false; t = G.models[+v] || t;
  }
  undo.length = 0; const groups = [];
  log(`Strafing Attack: ${nm(m)} swoops over ${nm(t)}.`, m.side);
  await wingHit(m, t, 'Strafing Attack', groups);
  if (t.alive && !t.prone) await knockOver(t, groups, m);
  tray('Strafing Attack', groups); G.ver++;
  return true;
}
/* after a Full Force Charge that left nobody standing, it may end its Move on the spot, with a Strafing Attack along the way it came */
const canStopStrafe = m => !!(G && G.phase === 'move' && G.cur === m.id && m.st.act === 1 && strafer(m) && m.st.rode && !m.st.moved && !engaged(m) && strafeTargets(m, m.st.from).length);
async function stopAndStrafe(m) { if (!canStopStrafe(m)) return false; m.st.moved = m.st.walked || .001; await strafe(m, m.st.from); if (!U(m).powers || m.st.cast) finishActivation(m); afterAction(); return true; }
/* Do not talk to me of Dragon fire (Thranduil): at the start of his Activation, before he Moves, for a Will Point */
function canDragonFire(m) {
  if (!flag(m, 'dragonFire') || !m.alive || !G || G.phase !== 'move' || m.side !== G.active || m.st.dragonFire || will(m) < 1) return false;
  if (m.st.moved || m.st.walked || engaged(m)) return false;
  return G.cur === m.id ? m.st.act === 1 : !canActivate(m, true);
}
const dragonFireFoes = m => alive(other(m.side)).filter(o => !hiddenM(o) && !o.engine && o.on == null && !engaged(o) && edge(o, m) <= 3 + 1e-6);
async function dragonFire(m) {
  if (!canDragonFire(m) || !await beginActivation(m) || !m.alive || will(m) < 1) return false;
  spendWill(m, 1); m.st.dragonFire = 1; undo.length = 0; G.ver++;
  log(`“Do not talk to me of Dragon fire”: ${nm(m)} causes Terror until the end of the turn.`, m.side);
  if (isCav(m)) { refresh(); return true; }
  const left = dragonFireFoes(m).sort((a, b) => edge(b, m) - edge(a, m)), groups = [];   // the farthest first: he then makes room for the others
  let all = isAI(m.side);
  while (left.length) {
    let t = left[0];
    if (!all && left.length > 1) {
      const r = await ask(`<h3>Do not talk to me of Dragon fire</h3><p>Each of these enemies takes a Courage Test and flees from ${esc(nm(m).split(',')[0])} if it fails. Who is next?</p><div class="choice">${left.map(o => `<button data-v="${o.id}">${esc(nm(o))} (${fmt(edge(o, m))}, Courage ${S(o).c}+)</button>`).join('')}</div><div class="btnrow"><button class="seal" data-v="all">All of them, the farthest first</button></div>`, m.side);
      if (r.v === 'all') all = true; else t = left.find(o => o.id === +r.v) || t;
    }
    left.splice(left.indexOf(t), 1); if (!t.alive) continue;
    if (!await courage(t, 'dragonFire', groups, { vs: m })) await fleeFrom(t, m);
  }
  if (groups.length) tray('Do not talk to me of Dragon fire', groups);
  G.ver++; refresh(); return true;
}
/* Move Directly Away from m: straight back, as far as the Move goes or until something is in the way. Whoever Moved cannot Move again this turn */
async function fleeFrom(t, m) {
  if (t.fx.transfix || t.paralysed || t.st.knocked || flag(t, 'immovable') && !flag(t, 'chariot')) { log(`${nm(t)} fails the test but cannot move.`, t.side); return; }
  const L = cdist(t, m) || 1, ux = (t.x - m.x) / L, uz = (t.z - m.z) / L, bud = t.prone ? 1 : S(t).mv;
  let to = null;
  for (let d = bud; d >= .25 && !to; d -= .25) {
    const x = t.x + ux * d, z = t.z + uz * d;
    if (flag(t, 'fly') && !t.prone) { const p = findPath(t, x, z, 'move'); if (!p.err) to = { x, z, d }; continue; }
    const pts = [[t.x, t.z], [x, z]]; if (endBlocked(t, x, z) || segClear(t, t.x, t.z, x, z, 'move') || pathCost(t, pts) > bud + 1e-6) continue;
    to = { x, z, d };
  }
  if (!to) { log(`${nm(t)} fails the test but has nowhere to go.`, t.side); return; }
  const from = [t.x, t.z]; t.x = to.x; t.z = to.z; t.rot = Math.atan2(ux, uz); if (flag(t, 'warBeast')) syncAboard(t);
  t.st.moved = (t.st.moved || 0) + to.d; t.st.stunned = 2; G.ver++; animPath(t, [from, [t.x, t.z]]);
  log(`${nm(t)} flees ${fmt(to.d)} from ${nm(m)} and cannot Move again this turn.`, t.side);
}
/* Vengeful Fury (Tauriel): the Kili of her army has been removed as a casualty. It does not apply in Rangers of Mirkwood */
const kiliLost = m => U(m).flags.vengefulFury && G && G.models && armyOf(m) !== 'RMW' ? G.models.find(o => o.side === m.side && (o.uid === 'kili_ch' || o.uid === 'kili') && !o.alive && !o.reserve && !hiddenM(o)) || null : null;
/* The Line of Durin: a living Thorin counts as a banner for Victory Points */
const thorinBanner = side => G.sides[side].key === 'AR' && alive(side).some(m => m.uid === 'thorin_king') ? 1 : 0;
/* ================= The people of Lake-town ================= */
const isLakeTown = m => kwHas(m, 'Lake-town');
/* Da! Down Here! (Bard): how many of Sigrid and Tilda are within 6" of him */
const SISTERS = ['sigrid', 'tilda'];
const sistersOf = (m, r) => G && G.models ? alive(m.side).filter(o => SISTERS.includes(o.uid) && !hiddenM(o) && edge(o, m) <= r + 1e-6) : [];
const downHere = m => sistersOf(m, 6).length;
/* Family Bond (Bain) */
const nearSisters = m => sistersOf(m, 3).length > 0;
/* the slain kin that a model must avenge: a brother (Unbreakable Bond, Elladan and Elrohir) or a member of Bard's Family */
const slainKin = m => {
  const brother = flag(m, 'twin') ? G.models.find(o => o.uid === flag(m, 'twin') && o.side === m.side && !o.alive) : null;
  return brother ? [brother] : flag(m, 'avenges') ? G.models.filter(o => flag(m, 'avenges').includes(o.uid) && o.side === m.side && !o.alive && o.slain) : [];
};
/* Dubious Counsel (Alfrid): at the start of his Activation, for another friendly Lake-town Hero within 6" */
const COUNSEL = ['', 'loses a Might Point, and Alfrid gains one', 'regains a Will Point', 're-rolls To Wound rolls of a natural 1 in Strikes this turn', 'is Fearless this turn', 'has +1 Fight this turn', 'regains a Might Point'];
const counselTargets = m => alive(m.side).filter(o => o !== m && isHero(o) && isLakeTown(o) && !hiddenM(o) && edge(o, m) <= 6 + 1e-6);
async function dubiousCounsel(m) {
  const list = counselTargets(m); if (!list.length) return;
  const ai = isAI(m.side); let t;
  if (ai) t = window.AI && AI.counselWho ? AI.counselWho(m, list) : null;
  else {
    const r = await ask(`<h3>Dubious Counsel</h3><p>${esc(nm(m))} may give counsel to another Lake-town Hero within 6″. The D6 decides what it does (on a 1 the Hero loses a Might Point), and Alfrid may change it by 1 for each Will Point he spends (${will(m)} left).</p><div class="btnrow col">${list.map(o => `<button data-v="${o.id}">${esc(nm(o))} · ${o.M} Might, ${o.W} Will</button>`).join('')}<button class="seal" data-v="n">No counsel this turn</button></div>`, m.side);
    t = r.v === 'n' ? null : G.models[+r.v];
  }
  if (!t) return;
  await rollGate(null, m.side, 'Dubious Counsel', { text: nm(t) });
  const nat = d6(), w = will(m), can = [1, 2, 3, 4, 5, 6].filter(k => Math.abs(k - nat) <= w); let v = nat;
  if (can.length > 1) {
    if (ai) v = window.AI && AI.counselWhat ? AI.counselWhat(m, t, nat, can) : nat;
    else v = +(await ask(`<h3>Dubious Counsel: a ${nat}</h3><p>What does ${esc(nm(t))} make of it? Each point of difference costs Alfrid a Will Point (${w} left).</p><div class="btnrow col">${can.map(k => `<button ${k === nat ? 'class="seal"' : ''} data-v="${k}">${k}: he ${COUNSEL[k]}${k === nat ? '' : ` · ${Math.abs(k - nat)} Will`}</button>`).join('')}</div>`, m.side)).v || nat;
  }
  if (v !== nat) spendWill(m, Math.abs(v - nat));
  const [M0, W0] = U(t).mwf; let done = true;
  if (v === 1) { if (t.M > 0) { t.M--; m.M++; } else done = false; }
  else if (v === 2) { if (t.W < W0) t.W++; else done = false; }
  else if (v === 6) { if (t.M < M0) t.M++; else done = false; }
  else t.st.counsel = v;
  undo.length = 0; G.ver++;
  const res = done ? `${nm(t)} ${COUNSEL[v]}` : 'no effect';
  tray('Dubious Counsel', [{ label: `Dubious Counsel: ${nm(t)}${v !== nat ? `, ${nat} changed to ${v}` : ''}`, side: m.side, dice: [nat], ok: done && v !== 1, res }]);
  log(`Dubious Counsel: Alfrid rolls ${nat}${v !== nat ? ` and spends ${Math.abs(v - nat)} Will to make it a ${v}` : ''}: ${res}.`, m.side); refresh();
}
/* The Master of Lake-town. masterNear: the friendly Master with Will left, within 6" and sight of m (The Master's Puppet, Everyone has a Price) */
const masterNear = m => alive(m.side).find(o => flag(o, 'moneybags') && !hiddenM(o) && will(o) > 0 && edge(o, m) <= 6 + 1e-6 && canSee(m, o)) || null;
const GUARDS = ['braga', 'guard_captain', 'laketown_guard'];
const guardOfBraga = m => flag(m, 'hasPrice') && alive(m.side).some(o => flag(o, 'guardCaptain') && will(o) > 0 && edge(o, m) <= 3 + 1e-6);
/* "If you think I'm giving you a weapon Dwarf, you are sorely mistaken" (Rangers of Mirkwood): Elves and Dwarves gain nothing from each other's Heroic Actions, nor (heroicFor) Stand Fast! */
/* Shank & Wrot (Besiegers of the Hornburg): the same between friendly Mordor and Dunland models */
const mistrust = (h, o) => h.side === o.side && (armyOf(o) === 'BH' && ((kwHas(h, 'Mordor') && kwHas(o, 'Dunland')) || (kwHas(h, 'Dunland') && kwHas(o, 'Mordor'))) || armyOf(o) === 'RMW' && ((kwHas(h, 'Elf') && kwHas(o, 'Dwarf')) || (kwHas(h, 'Dwarf') && kwHas(o, 'Elf'))));
/* Air of Self-importance (Army of Lake-town): these three take no part in a Heroic Action of Bard or his Family */
const snubs = (h, o) => mistrust(h, o) || armyOf(o) === 'ALT' && ['master_laketown', 'alfrid', 'braga'].includes(o.uid) && ['bard', 'bain', 'sigrid', 'tilda'].includes(h.uid);
/* Stubborn to a Fault and "I Shall Protect You" (Army of Lake-town) */
const stubborn = m => armyOf(m) === 'ALT' && kwHas(m, 'Dwarf');
const protects = m => armyOf(m) === 'ALT' && m.uid === 'tauriel' && alive(m.side).some(o => kwHas(o, 'Dwarf') && engaged(o) && edge(o, m) <= 3 + 1e-6);
/* Moneybags: before the Heroic Actions of the Fight Phase. st.moneybags is the Master they serve as their banner */
const moneyMen = m => alive(m.side).filter(o => GUARDS.includes(o.uid) && !hiddenM(o) && edge(o, m) <= 6 + 1e-6);
async function moneybags() {
  for (const m of alive().filter(o => flag(o, 'moneybags') && !o.fx.transfix && !o.paralysed && will(o) > 0)) {
    const men = moneyMen(m), fighting = men.filter(o => engaged(o)); if (!fighting.length) continue;
    const go = isAI(m.side) ? !window.AI || !AI.moneybags || AI.moneybags(m, fighting)
      : (await ask(`<h3>Moneybags</h3><p>${esc(nm(m))} may spend a Will Point (${will(m)} left). ${men.length} of his men within 6″, ${fighting.length} of them in Combat, then have +1 Fight and treat him as a banner until the end of the turn.</p><div class="btnrow"><button class="seal" data-v="y">Spend a Will Point</button><button data-v="n">Keep it</button></div>`, m.side)).v === 'y';
    if (!go) continue;
    spendWill(m, 1); for (const o of men) o.st.moneybags = m.id;
    G.ver++; log(`Moneybags: ${nm(m)} opens his purse. ${men.length} of his men have +1 Fight and treat him as a banner this turn.`, m.side); refresh();
  }
}
/* The Master's Coin: once the Master is done, within 3" of Braga */
const coinTarget = m => !flag(m, 'moneybags') || armyOf(m) !== 'ALT' || m.st.coin || will(m) < 1 || !inActivation(m) ? null : alive(m.side).find(o => o.uid === 'braga' && o.W < U(o).mwf[1] && edge(o, m) <= 3 + 1e-6) || null;
async function masterCoin(m) {
  const b = coinTarget(m); if (!b) return;
  if (!m.st.act && !await beginActivation(m)) return;
  m.st.coin = 1; spendWill(m, 1); b.W++; undo.length = 0;
  if (G.cur === m.id) finishActivation(m);
  G.ver++; log(`The Master’s Coin: ${nm(m)} spends a Will Point and ${nm(b)} regains one.`, m.side); refresh();
}
/* Price of Greed: at the start of the battle the enemy names the Hero who bears the gold; his coming is a Courage Test for the Master */
async function priceOfGreed() {
  for (const m of mustered().filter(o => flag(o, 'moneybags') && o.greedBearer == null)) {
    const foe = other(m.side), list = mustered(foe).filter(o => isHero(o) && !o.engine); if (!list.length) continue;
    let t = list.slice().sort((a, b) => S(b).mv + S(b).f - S(a).mv - S(a).f || U(b).pts - U(a).pts)[0];
    if (!isAI(foe) && list.length > 1) t = G.models[+(await ask(`<h3>Price of Greed</h3><p>Name the Hero who bears a great sum of gold. If he Moves into base contact with the ${esc(nm(m))}, the Master must pass a Courage Test or flee the battle.</p><div class="btnrow col">${list.map(o => `<button ${o === t ? 'class="seal"' : ''} data-v="${o.id}">${esc(nm(o))} · Move ${S(o).mv}″, Fight ${S(o).f}</button>`).join('')}</div>`, foe)).v] || t;
    m.greedBearer = t.id; G.ver++; log(`Price of Greed: ${nm(t)} bears a great sum of gold. The ${nm(m)} had better keep away from him.`, foe);
  }
}
async function greedTest(b) {
  const m = alive(other(b.side)).find(o => o.greedBearer === b.id && touching(o, b)); if (!m || !b.alive) return;
  delete G.passed[m.id + 'greed']; if (undo.length) undo[undo.length - 1].clean = false;
  const groups = [], ok = await courage(m, 'greed', groups); tray('Price of Greed', groups);
  if (ok) return;
  kill(m, 'flees with his gold'); refresh();
}
/* Save the Gold! */
function saveTheGold(m, why) {
  if (m.W >= U(m).mwf[1]) return;
  m.W++; G.ver++; log(`Save the Gold!: ${nm(m)} regains a Will Point (${why}).`, m.side);
}
const atMarker = m => objLive().some(o => (o.kind === 'obj' || o.kind === 'supply') && Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= .06);
function saveAtMarkers() { for (const m of alive()) if (flag(m, 'moneybags') && atMarker(m)) saveTheGold(m, 'at an Objective Marker'); }
/* ================= Survivors of Lake-town ================= */
/* Saviour of Lake-town: other friendly Lake-town models within 6" of Bard, never Alfrid. The banner is in LORD_BANNERS (js/game/12) */
const saviourOf = m => !!(G && G.models && G.sides) && armyOf(m) === 'SL' && isLakeTown(m) && m.uid !== 'bard' && m.uid !== 'alfrid' && alive(m.side).some(b => b.uid === 'bard' && !hiddenM(b) && edge(b, m) <= 6 + 1e-6);
/* Archers, this way! (Percy): a natural 1 To Hit may be re-rolled within 6" and sight of him; it counts for Percy himself too */
const archersThisWay = m => isLakeTown(m) && alive(m.side).some(p => flag(p, 'archersThisWay') && !hiddenM(p) && (p === m || (edge(p, m) <= flag(p, 'archersThisWay') + 1e-6 && canSee(p, m))));
/* Stand by our Men! (Hilda-Bianca): in a turn in which she Charged, she and the Lake-town Warriors within 3" have +1 To Wound in Strikes */
const standByMen = m => isLakeTown(m) && alive(m.side).some(h => flag(h, 'standByMen') && h.st.charged && !hiddenM(h) && (h === m || (!isHero(m) && edge(h, m) <= flag(h, 'standByMen') + 1e-6)));
/* Onwards Men of Esgaroth (Lake-town Militia) */
const onwards = m => !!flag(m, 'onwards') && alive(m.side).some(h => h !== m && isHero(h) && isLakeTown(h) && engaged(h) && edge(h, m) <= flag(m, 'onwards') + 1e-6);
/* ================= Muster of Isengard ================= */
/* Isengard Unleashed: in the first turn every Uruk-hai Hero may declare a Heroic March, for free, also one who has none on his profile; Uruk-hai Captains gain Heroic Strike */
const unleashed = m => armyOf(m) === 'MI' && G.turn === 1 && isHero(m) && kwHas(m, 'Uruk-hai');
const captainStrike = m => armyOf(m) === 'MI' && m.uid === 'uruk_captain';
/* ================= Champions of Erebor and Erebor Reclaimed ================= */
/* "The Dwarves, they're rallying" (`rallying` in the ARMY entry): every Infantry Hero may declare a Heroic March, and Infantry that takes part in one can still Charge */
const rallies = m => !!(ARMY[armyOf(m)] || {}).rallying && kwHas(m, 'Infantry') && !isCav(m);
const noMarchCharge = m => (m.st.atDouble != null || !!m.fx.hmarch) && !rallies(m);
/* "To the King!" (`toTheKing`): only Infantry Heroes at the beginning of the game (set in buildArmies) */
const toTheKing = m => !!(G.sides[m.side] && G.sides[m.side].onlyHeroes) && !!(ARMY[armyOf(m)] || {}).toTheKing;
/* Protect the Young (Ori): other friendly Erebor Heroes within 6" fight two-handed without the -1 on the Duel Roll */
const protectedYoung = m => isHero(m) && alive(m.side).some(o => o !== m && flag(o, 'protectYoung') && kwHas(m, circleOf(o, 'protectYoung')) && !hiddenM(o) && edge(o, m) <= 6 + 1e-6);
/* two-handed without the -1 */
const freeTwoHanded = m => !!flag(m, 'burly') || protectedYoung(m);
/* The King's Axemen (Dwalin): only within 3" of Thorin, chosen at the beginning of a Combat */
const axemenNear = m => !!flag(m, 'kingsAxemen') && !m.fx.transfix && alive(m.side).some(o => o.uid === flag(m, 'kingsAxemen') && !hiddenM(o) && edge(o, m) <= 3 + 1e-6);
/* ---------- the Hill Tribes: Usurpers of Edoras (UE) and Besiegers of the Hornburg (BH) ---------- */
/* Dunlending Heritage (Freca): friendly Dunland Warriors within 6" have +1 Fight. Edoras Shall Fall (Lord Thorne): in the Fight Phase the same for Rohirrim Traitors */
function hillFight(m) {
  if (!G || !G.models || armyOf(m) !== 'UE' || isHero(m)) return 0;   // the only list with Freca and Lord Thorne
  const near = k => G.models.some(o => o.alive && !hiddenM(o) && o.side === m.side && U(o).flags[k] && edge(o, m) <= 6 + 1e-6);
  return (kwHas(m, 'Dunland') && near('heritage') ? 1 : 0) + (m.uid === 'rohirrim_traitor' && G.phase === 'fight' && near('edorasFall') ? 1 : 0);
}
/* +1 To Wound in Strikes. Barbarous Killers (UE): Dunland models against a Hero. The Promise of Wealth (BH): Dunland Warriors within range of an Objective Marker */
const hillMod = (w, t) => w.side === t.side || !kwHas(w, 'Dunland') ? 0 : (armyOf(w) === 'UE' && isHero(t)) || (armyOf(w) === 'BH' && !isHero(w) && byObjective(w)) ? 1 : 0;
/* Dunlending Commander (Targg): his side won the roll for Priority this turn and gave it away (G.gaveWay, set in 07) */
const targgNear = m => !!G.gaveWay && G.gaveWay.side === m.side && G.gaveWay.turn === G.turn && !isHero(m) && kwHas(m, 'Dunland') && alive(m.side).some(o => flag(o, 'dunCommander') && !hiddenM(o) && edge(o, m) <= 6 + 1e-6);
/* Wulf's Revenge (BH): once per game a free Heroic Challenge at the enemy General, whatever his Heroic Tier. Returns that General if he can be challenged now */
function revengeFoe(m) {
  if (m.uid !== 'wulf' || armyOf(m) !== 'BH' || m.revengeUsed || m.ringOn) return null;
  const e = G.models[G.sides[other(m.side)].general], L = chalList();
  if (!e || !e.alive || e.ringOn || hiddenM(e) || edge(m, e) > 6 + 1e-6) return null;
  if (L.some(c => chalLive(c) && (c.by === m.id || (c.acc && (c.tgt === m.id || c.by === e.id || c.tgt === e.id)))) || L.some(c => !c.acc && c.by === e.id && c.tgt === m.id)) return null;
  return e;
}
/* he declared a Heroic Challenge: is it the free one? Only asked when he could challenge somebody else for Might */
async function wulfsRevenge(m) {
  const e = revengeFoe(m); if (!e) return false;
  if (!isAI(m.side) && might(m) > 0 && challengeTargets(m).some(t => t !== e)
    && (await ask(`<h3>Wulf’s Revenge</h3><p>Once per game Wulf may challenge the enemy General, ${esc(nm(e))}, for free. Another Hero costs Might as usual.</p><div class="btnrow"><button class="seal" data-v="y">Challenge the General for free</button><button data-v="n">Another Hero, for Might</button></div>`, m.side)).v !== 'y') return false;
  m.revengeUsed = 1; m.st.revenge = e.id; log(`Wulf’s Revenge: ${nm(m)} challenges the enemy General for free (once per game).`, m.side);
  return true;
}
/* Call ‘the Beast’ (Shank): at the start of his Activation, for a Will Point. The Snow Troll must then Charge if it can, is Fearless and re-rolls failed To Wound rolls in Strikes, all this turn */
const calledBeast = m => alive(m.side).find(o => flag(o, 'hornedCharge') && !hiddenM(o) && !engaged(o) && !o.st.act && !o.st.called && edge(o, m) <= 6 + 1e-6) || null;
async function callBeast(m) {
  const t = will(m) > 0 && calledBeast(m); if (!t || m.st.beastAsked) return;
  const near = chargeable(t); if (!near.length) return;   // nothing it can reach: do not ask
  m.st.beastAsked = 1;
  const yes = isAI(m.side) || (await ask(`<h3>Call ‘the Beast’</h3><p>Shall ${esc(nm(m))} spend a Will Point (${will(m)} left)? This turn the Snow Troll must then Charge if it can (${near.length} ${near.length === 1 ? 'enemy' : 'enemies'} within reach now), is Fearless and re-rolls failed To Wound rolls in Strikes.</p><div class="btnrow"><button class="seal" data-v="y">Call the Beast</button><button data-v="n">Not now</button></div>`, m.side)).v === 'y';
  if (!yes) return;
  spendWill(m, 1); t.st.called = 1; G.ver++; log(`${nm(m)} calls ‘the Beast’: the Snow Troll must Charge if it can, is Fearless and re-rolls failed To Wound rolls this turn.`, m.side);
}
/* what Shank and Wrot gain when they slay an enemy in Combat: Loot the Bodies (a trinket on a 6, scored in prisonerVP) and Tasty Fingers (Wrot, 4+: a Wound or a Fate Point back) */
async function scavenge(m, t, groups) {
  if (!m || !m.alive || m.side === t.side || G.phase !== 'fight') return;
  if (flag(m, 'loot')) {
    const r = d6(), sd = G.sides[m.side]; groups.push({ label: `Loot the Bodies: ${nm(m)}`, side: m.side, dice: [r], ok: r === 6, res: r === 6 ? 'a trinket!' : 'nothing' });
    if (r === 6) { sd.trinkets = (sd.trinkets || 0) + 1; log(`Loot the Bodies: ${nm(m)} finds a trinket (${sd.trinkets} so far).`, m.side); }
  }
  const hurtW = m.w < m.wMax, hurtF = m.F < (U(m).mwf || [0, 0, 0])[2];
  if (flag(m, 'tastyFingers') && (hurtW || hurtF)) {
    await rollGate(groups, m.side, 'Tasty Fingers', { text: nm(m), need: 4 });
    const r = d6(); groups.push({ label: `Tasty Fingers: ${nm(m)} (4+)`, side: m.side, dice: [r], ok: r >= 4, res: r >= 4 ? 'delicious' : 'no gain' });
    if (r < 4) return;
    const k = !hurtF || (hurtW && isAI(m.side)) ? 'w' : !hurtW ? 'f'
      : (await ask(`<h3>Tasty Fingers</h3><p>What does ${esc(nm(m))} regain?</p><div class="btnrow"><button class="seal" data-v="w">A Wound</button><button data-v="f">A Fate Point</button></div>`, m.side)).v;
    if (k === 'w') m.w++; else m.F++;
    G.ver++; log(`Tasty Fingers: ${nm(m)} regains a ${k === 'w' ? 'Wound' : 'Fate Point'}.`, m.side);
  }
}
