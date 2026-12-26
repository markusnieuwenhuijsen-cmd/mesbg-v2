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
const FLATPROP = ['shards', 'nest', 'gold', 'greatEye'];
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
  for (const o of liveProps().filter(o => !o.carried && o.kind !== 'dwarfMirror' && !FLATPROP.includes(o.kind))) {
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
const propName = o => o.kind === 'dwarfMirror' ? 'a Dwarven Mirror' : o.kind === 'greatEye' ? 'the Great Eye Marker' : o.kind === 'nest' ? 'the Nest' : o.kind === 'gold' ? 'a Gold Marker' : o.kind === 'drum' ? (o.drumKind === 'blackshield' ? 'the Blackshield Drum' : 'the Goblin Drum') : 'the Mirror';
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
  const L = HALF, pts = []; for (let a = -L + 4; a <= L - 4; a += 4) pts.push({ x: a, z: L }, { x: a, z: -L }, { x: L, z: a }, { x: -L, z: a });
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
  for (const cap of G.models.filter(m => m.side === side && m.reserve && m.captain && flag(m, 'ambush'))) {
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
  for (const o of under) { if (flag(o, 'fly')) continue; await woundRoll({ src: m, str: 4, tgt: o, groups, label: `Tremor S4 → ${nm(o)}` }); if (o.alive) await knockOver(o, groups, m); }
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
  const foe = other(ds), pool = alive(foe), n = Math.min(3, pool.length); if (!n) return;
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
function lustTargets(m) {
  if (cried(m)) return [];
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
    if (gold.some(o => !o.gone && o.carrier != null && G.models[o.carrier].alive)) add(other(ds), 2, 'still carrying Smaug’s gold');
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
