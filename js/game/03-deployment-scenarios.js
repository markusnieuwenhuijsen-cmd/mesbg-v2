/* War Table – rules engine, part 3 of 16: deployment, objectives, supplies and scoring helpers. The parts share their names and load in this order (index.html). */
/* ================= Matched Play deployment (Matched Play Guide p.12-19) =================
   Domination first has its objectives placed by the players: one in the centre, then the winner of a roll-off places one
   at least 12″ from the others and 6″ from every edge, the other player the next, and they alternate the last two.
   Then both roll again: the winner picks a deployment zone and deploys one Warband, and the players alternate Warbands
   (a player whose Warbands are all down lets the other deploy the rest). A Warband not yet deployed is off the table:
   its models are not drawn and cannot be touched. */
const hiddenM = m => !!(G && G.phase === 'deploy' && m.undeployed);
const wbsOf = side => [...new Set(G.models.filter(m => m.side === side).map(m => m.wb))];
const depLeft = side => wbsOf(side).filter(wb => !G.dep.done[side].includes(wb) && !(G.dep.tr && side === 'evil' && wb === G.dep.tr.wb));
const capOf = (side, wb) => G.models.find(m => m.side === side && m.wb === wb && m.captain);
/* a Mirror, Drum or Nest stays off the table with its Warband */
function propHidden(o) {
  if (o.wait) return true;   // it comes on with its Warband
  if (!G || G.phase !== 'deploy' || !G.dep) return false;
  const own = G.models.filter(m => m.side === o.owner);
  if (o.kind === 'mirror') { const g = own.find(m => m.gear.mirror); return !!g && hiddenM(g); }
  if (o.kind === 'drum') { const c = own.filter(m => m.drumOf === o.id); return c.length > 0 && c.every(hiddenM); }
  if (o.kind === 'nest') { const d = own.filter(m => flag(m, 'nest')); return d.length > 0 && d.every(hiddenM); }
  return false;
}
/* the edge a model deploys from, and the model it must stay within 6″ of: Gríma the traitor belongs to an enemy Warband here */
const zoneSide = m => m.traitor ? other(m.side) : m.side;
const leaderOf = m => m.traitor && G.dep && G.dep.tr ? G.models[G.dep.tr.hero] : G.models.find(o => o.side === m.side && o.wb === m.wb && o.captain);
const canDeployNow = m => !G.dep || !!(G.dep.cur && m.side === G.dep.cur.side && m.wb === G.dep.cur.wb && !m.undeployed);
function rollOff(title) {
  const t = [];
  for (;;) {
    const g = d6(), e = d6(); t.push([g, e]);
    if (g !== e) { const w = g > e ? 'good' : 'evil'; tray(title, [{ label: 'Good', side: 'good', dice: [g] }, { label: 'Evil', side: 'evil', dice: [e] }, { label: 'Winner', side: 'n', dice: [], ok: true, res: SIDE[w].naam }]); return { win: w, g, e }; }
  }
}
function depStart() {
  if (!G || !G.guide) return;
  const due = treasureDue(), next = G.scen === 'domination' ? 'objectives' : scenOf().arrive === 'maelstrom' ? 'warbands' : 'zone';
  G.dep = { stage: due ? 'treasure' : next, next, who: due ? other(due) : 'good', cur: null, done: { good: [], evil: [] } };
  for (const m of G.models) m.undeployed = 1;
  depContinue();
}
/* where an objective may go now; '' when the spot is fine */
function objSpotWhy(x, z) {
  if (Math.abs(x) > HALF - 6 + 1e-6 || Math.abs(z) > HALF - 6 + 1e-6) return 'less than 6″ from a table edge';
  const near = G.obj.find(o => Math.hypot(o.x - x, o.z - z) - 2 * OBJR < 12 - 1e-6); if (near) return 'less than 12″ from another objective';
  if (terrainBlock(x, z, OBJR + .3, 1)) return 'in the way of the terrain';
  return '';
}
function objSpots() { const out = []; for (let x = -HALF + 6; x <= HALF - 6; x += 1) for (let z = -HALF + 6; z <= HALF - 6; z += 1) if (!objSpotWhy(x, z)) out.push([x, z]); return out; }
function depPlaceObj(side, x, z) {
  const D = G.dep; if (!D || D.stage !== 'objectives' || side !== D.who) return false;
  const why = objSpotWhy(x, z); if (why) { flash(`An objective cannot go there: ${why}.`); return false; }
  G.obj.push({ id: G.obj.length, kind: 'obj', x, z, r: OBJR }); G.ver++;
  log(`${SIDE[side].naam} places objective ${G.obj.length}.`, side);
  D.who = other(side);
  // when no spot is left that keeps 12″ from the others, the next objective goes where it is farthest from them
  if (G.obj.length < 5 && !objSpots().length) {
    let best = null, bd = -1;
    for (let gx = -HALF + 6; gx <= HALF - 6; gx += .5) for (let gz = -HALF + 6; gz <= HALF - 6; gz += .5) { if (terrainBlock(gx, gz, OBJR + .3, 1)) continue; const d = Math.min(...G.obj.map(o => Math.hypot(o.x - gx, o.z - gz))); if (d > bd) { bd = d; best = [gx, gz]; } }
    if (best) { G.obj.push({ id: G.obj.length, kind: 'obj', x: best[0], z: best[1], r: OBJR }); log(`No spot was left 12″ from the others: objective ${G.obj.length} goes where it is farthest from them.`); D.who = other(D.who); }
  }
  depContinue();
  return true;
}
function aiObjSpot(side) { const sp = objSpots(); return sp.length ? sp[Math.floor(Math.random() * sp.length)] : null; }
/* The roll-off winner picks the other edge: everything set up so far turns half a circle round the centre of the table */
function swapEdges() {
  G.edge = { good: -edgeSg('good'), evil: -edgeSg('evil') };
  for (const m of G.models) { m.x = -m.x; m.z = -m.z; m.rot = (m.rot || 0) + Math.PI; }
  for (const o of G.props || []) { o.x = -o.x; o.z = -o.z; }
  setupSupplies();
  G.ver++;
}
const askRollOff = async (D, title) => { D.asking = 1; await rollGate(null, 'any', title, { text: 'Both sides roll a D6; the highest wins' }); D.asking = 0; };
async function depContinue() {
  const g0 = G; if (!G || G.phase !== 'deploy' || !G.dep || G.dep.asking) return;
  const D = G.dep, alive0 = () => G === g0 && G.phase === 'deploy';
  if (['good', 'evil'].some(s => hoardHas(s, 'dark') && G.sides[s].night == null)) { D.asking = 1; refresh(); await chooseNight(); if (!alive0()) return; D.asking = 0; }   // Cover of Darkness (The Three Trolls)
  if (D.stage === 'treasure') {   // Spoils of War (Expedition to the East): before anything else
    if (treasureDue()) { D.who = other(treasureDue()); return refresh(); }
    D.stage = D.next; D.who = 'good';
  }
  if (D.stage === 'objectives') {
    if (G.obj.length < 5) {
      if (!D.objWin) { if (gateFor('any').length) await askRollOff(D, 'Roll-off: placing the objectives'); if (!alive0()) return; const r = rollOff('Domination · placing objectives'); D.objWin = r.win; D.who = r.win; log(`${SIDE[r.win].naam} wins the roll-off (${r.g} against ${r.e}) and places the second objective; the players then take turns.`, r.win); }
      return refresh();
    }
    D.stage = 'zone';
  }
  if (D.stage === 'zone') {
    if (!D.zoneWin) { if (gateFor('any').length) await askRollOff(D, 'Deployment roll-off'); if (!alive0()) return; const r = rollOff('Deployment roll-off'); D.zoneWin = r.win; D.zoneRoll = [r.g, r.e]; }
    const w = D.zoneWin; D.who = w;
    let swap;
    if (G.camp) { if (!await pickCamp(w) || !alive0()) return; }
    else if (isAI(w)) swap = window.AI && AI.chooseEdge ? AI.chooseEdge(w) : false;
    else {
      D.asking = 1; refresh();
      const near = edgeSg(w) > 0 ? 'south' : 'north', far = near === 'south' ? 'north' : 'south';
      const r = await ask(`<h3>${arrives() ? 'Your table edge' : 'Deployment zone'}</h3><p><b class="${w}">${SIDE[w].naam}</b> wins the roll-off (${D.zoneRoll[0]} against ${D.zoneRoll[1]}) and ${arrives() ? 'picks a table edge. That army arrives there, the other army at the opposite edge, and each tries to escape by the edge of the enemy.' : 'picks the deployment zone, then deploys the first Warband. The armies then take turns, one Warband at a time.'}</p>
        <div class="btnrow"><button class="seal" data-v="keep">The ${near} edge (marked now)</button><button data-v="swap">The ${far} edge</button></div>`, w);
      if (!alive0()) return; D.asking = 0; swap = r.v === 'swap';
    }
    if (swap) swapEdges();
    if (G.camp) log(`${SIDE[w].naam} sets up its whole army first.`, w);
    else if (arrives()) log(`${SIDE[w].naam} arrives from the ${edgeSg(w) > 0 ? 'south' : 'north'} edge, ${SIDE[other(w)].naam} from the opposite one.`, w);
    else log(`${SIDE[w].naam} deploys from the ${edgeSg(w) > 0 ? 'south' : 'north'} edge and places the first Warband.`, w);
    if (!NET || NET.role !== 'guest') homeCam(humanSide() || 'good');
    D.stage = 'warbands'; D.who = w;
  }
  if (D.stage === 'mirrors' || D.stage === 'markers') return refresh();
  if (D.stage === 'warbands') {
    if (D.cur) return refresh();
    if (!D.trAsked) {
      D.trAsked = 1;
      const g = alive('evil').find(o => flag(o, 'wormtongue'));
      if (g) { D.asking = 1; refresh(); await chooseTraitor(g); if (!alive0()) return; D.asking = 0; }
    }
    if (arrives()) return armiesWait();
    const side = D.who, left = depLeft(side);
    if (!left.length) return depFinish();
    let wb = left[0];
    if (left.length > 1 && !isAI(side)) {
      D.asking = 1; refresh();
      const r = await ask(`<h3>Deploy a Warband</h3><p><b class="${side}">${SIDE[side].naam}</b>: which Warband goes on the table now?</p>
        <div class="choice">${left.map(k => { const c = capOf(side, k), n = G.models.filter(m => m.side === side && m.wb === k && !m.reserve).length; return `<button data-v="${k}">${esc(nm(c))} · ${n} model${n > 1 ? 's' : ''}</button>`; }).join('')}</div>`, side);
      if (!alive0()) return; D.asking = 0; wb = +r.v; if (!left.includes(wb)) wb = left[0];
    } else if (left.length > 1 && window.AI && AI.chooseWarband) wb = AI.chooseWarband(side, left);
    if (canAmbush(side, wb)) {
      D.asking = 1; refresh(); const keep = await keepAmbush(side, wb); if (!alive0()) return; D.asking = 0;
      if (keep) {   // in reserve: that counts as placing the Warband
        for (const m of G.models.filter(m => m.side === side && m.wb === wb)) { m.undeployed = 0; m.alive = 0; m.reserve = 1; m.x = 1000 + m.id * 3; m.z = 1000; }
        G.ver++; D.done[side].push(wb); D.who = depNext(side); log(`${SIDE[side].naam} keeps the Warband of ${nm(capOf(side, wb))} in reserve (Mercenary Ambush).`, side);
        return depContinue();
      }
    }
    if (scenOf().nearRoll) { await nearRoll(side, wb); if (!alive0()) return; }
    revealWarband(side, wb);
    D.cur = { side, wb };
    log(`${SIDE[side].naam} deploys the Warband of ${nm(capOf(side, wb))}.`, side);
    refresh();
  }
}
/* A Traitor Within: before either Army deploys Gríma's player picks: with Saruman's Warband, or among the enemy with a Hero of theirs.
   Without Saruman only the second is open to him. */
async function chooseTraitor(g) {
  const s = alive(g.side).find(o => o.uid === 'saruman'), hs = alive(other(g.side)).filter(o => isHero(o) && o.on == null && !o.reserve);
  let hero = null;
  if (!hs.length) { if (!s) return; }
  else if (isAI(g.side)) { const id = window.AI && AI.traitor ? AI.traitor(g, hs, s) : null; hero = hs.find(o => o.id === id) || (s ? null : hs[0]); }
  else {
    const r = await ask(`<h3>A Traitor Within</h3><p>Where does ${esc(nm(g))} deploy?${s ? '' : ' Without Saruman he hides among the enemy.'}</p><p class="sub">Among the enemy they take him for a friend: they cannot charge or shoot him, though they can target him with Magical Powers. That ends when he charges, burns supplies, or Saruman suffers a Wound.</p>
      <div class="btnrow col">${s ? '<button class="seal" data-v="s">With Saruman’s Warband</button>' : ''}${hs.map(o => `<button data-v="${o.id}">Among the enemy, with ${esc(nm(o))}</button>`).join('')}</div>`, g.side);
    hero = r.v === 's' ? null : hs.find(o => o.id === +r.v) || null;
  }
  if (!hero) { if (s) { g.wb = s.wb; g.captain = 0; log(`${nm(g)} deploys with Saruman.`, g.side); } return; }
  g.traitor = 1; G.dep.tr = { id: g.id, wb: g.wb, hero: hero.id };
  log(`A Traitor Within: ${nm(g)} hides among the enemy, with ${nm(hero)}.`, g.side); G.ver++;
}
/* Gríma is set down near the Hero he serves, once that Hero's Warband stands */
function revealTraitor(g, h) {
  g.undeployed = 0; g.x = 1000; g.z = 1000;
  for (let k = 0; k < 400; k++) {
    const a = k * 2.39996, d = h.r + g.r + .3 + k / 400 * 5.4, x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d;
    if ((G.phase === 'deploy' && !inZone(zoneSide(g), x, z, g.r)) || blockedAt(x, z, g, 1) || foesOf(g.side).some(o => Math.hypot(o.x - x, o.z - z) - o.r - g.r <= .06)) continue;
    g.x = x; g.z = z; g.rot = h.rot; snap(g); break;
  }
  G.ver++;
}
/* a Warband comes onto the table at its default spot; models that would stand on terrain, on a friend or outside the zone are placed afresh */
function revealWarband(side, wb) {
  const ms = G.models.filter(m => m.side === side && m.wb === wb);
  for (const m of ms) m.undeployed = 0;
  const live = ms.filter(m => m.alive), cap = capOf(side, wb);
  const bad = live.some(m => !inZone(side, m.x, m.z, m.r) || blockedAt(m.x, m.z, m, 1) || (!G.camp && m !== cap && Math.hypot(m.x - cap.x, m.z - cap.z) - cap.r - m.r > 6));
  if (bad) { for (const m of live) { m.x = 1000 + m.id * 3; m.z = 1000; } deployWarband(side, wb); if (G.camp) for (const m of live) if (m.on == null && !inZone(side, m.x, m.z, m.r)) for (const o of [m].concat(ridersOf(m))) campFull(o); }
  fixProps(side, wb);
  for (const m of live) snap(m);   // another edge or corner may have been picked since the figures were built
  G.ver++;
}
/* the Mirror, a Drum or a Nest that belongs to this Warband is set down near it again when its old spot no longer fits */
function fixProps(side, wb) {
  const ms = G.models.filter(m => m.side === side && m.wb === wb && m.alive);
  const inOwn = (x, z, r) => G.phase !== 'deploy' || inZone(side, x, z, r);   // a Warband that arrives later is bound to no zone
  const clear = (o, x, z) => Math.abs(x) <= HALF - o.r && Math.abs(z) <= HALF - o.r && !terrainBlock(x, z, o.r) && !G.models.some(q => q.alive && !hiddenM(q) && Math.hypot(q.x - x, q.z - z) < q.r + o.r + .05) && !(G.props || []).some(p => p !== o && !p.gone && Math.hypot(p.x - x, p.z - z) < p.r + o.r);
  const near = (o, c, ok) => { for (let k = 0; k < 160; k++) { const a = k * 2.39996, d = c.r + o.r + .1 + Math.floor(k / 12) * .4, x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; if (clear(o, x, z) && ok(x, z)) { o.x = x; o.z = z; return; } } };
  for (const o of G.props || []) {
    if (o.gone || o.owner !== side) continue;
    if (o.kind === 'mirror') { const g = ms.find(m => m.gear.mirror); if (!g) continue; const ok = (x, z) => Math.hypot(x - g.x, z - g.z) - o.r - g.r <= 6 && inOwn(x, z, o.r); if (!clear(o, o.x, o.z) || !ok(o.x, o.z)) near(o, g, ok); }
    if (o.kind === 'drum' && !o.carried) { const crew = ms.filter(m => m.drumOf === o.id); if (!crew.length) continue; const ok = (x, z) => inOwn(x, z, o.r) && crew.some(c => Math.hypot(x - c.x, z - c.z) - o.r - c.r <= 1); if (!clear(o, o.x, o.z) || !ok(o.x, o.z)) near(o, crew[0], ok); }
    if (o.kind === 'nest' && ms.some(m => flag(m, 'nest')) && !clear(o, o.x, o.z)) near(o, o, () => true);
  }
}
/* ---------- Dwarven Mirrors (Khazad-dûm): two 40mm markers, set down once both sides have deployed, anywhere but in the enemy deployment zone ---------- */
const MIRR = .8, MIRRORS = 2;
const dwarfMirrors = side => liveProps().filter(o => o.kind === 'dwarfMirror' && (!side || o.owner === side));
/* the side that still has mirrors to set down; `mirrorsUp` counts them, also those that are gone later */
const mirrorsDue = () => ['good', 'evil'].find(s => G.sides[s].key === 'KD' && (G.sides[s].mirrorsUp || 0) < MIRRORS) || null;
/* why a mirror cannot stand there; '' when it can */
function mirrorWhy(side, x, z, MIRR = .8) {   // the Campfire asks it too, with its own size
  if (Math.abs(x) > HALF - MIRR || Math.abs(z) > HALF - MIRR) return 'off the table';
  if (G.camp ? Math.hypot(x + G.camp[side][0] * HALF, z + G.camp[side][1] * HALF) - MIRR < zoneDepth() : scenOf().middle ? Math.hypot(x, z + edgeSg(side) * HALF) - MIRR < zoneDepth() : -edgeSg(side) * z + MIRR > HALF - zoneDepth() + 1e-6) return 'in the enemy deployment zone';
  if (terrainBlock(x, z, MIRR)) return 'in the way of the terrain';
  if (G.models.some(m => m.alive && m.on == null && !hiddenM(m) && Math.hypot(m.x - x, m.z - z) < m.r + MIRR + .02)) return 'a model stands there';
  if ((G.props || []).some(o => !o.gone && !FLATPROP.includes(o.kind) && Math.hypot(o.x - x, o.z - z) < o.r + MIRR + .02) || (G.obj || []).some(o => o.kind === 'supply' && !o.gone && Math.hypot(o.x - x, o.z - z) < o.r + MIRR + .02)) return 'something else stands there';
  return '';
}
function setDwarfMirror(side, x, z) {
  const sd = G.sides[side], n = sd.mirrorsUp || 0;
  G.props = G.props || []; G.props.push({ id: 700 + (side === 'evil' ? 10 : 0) + n, kind: 'dwarfMirror', owner: side, x, z, r: MIRR });
  sd.mirrorsUp = n + 1; G.ver++;
  log(`${SIDE[side].naam} sets down a Dwarven Mirror.`, side);
}
/* the NPC wants its mirrors ahead of its battle line, one to each side of the middle, and clear of the objectives */
function aiMirrorSpot(side) {
  const ms = alive(side).filter(m => m.on == null && !m.engine), sg = edgeSg(side); if (!ms.length) return null;
  const cx = ms.reduce((s, m) => s + m.x, 0) / ms.length, front = Math.min(...ms.map(m => sg * m.z)), n = G.sides[side].mirrorsUp || 0;
  const wx = Math.max(-HALF + 3, Math.min(HALF - 3, cx + (n ? 5 : -5))), wz = sg * (front - 4);
  let best = null, bd = 1e9;
  for (let x = -HALF + 1; x <= HALF - 1; x += 1) for (let z = -HALF + 1; z <= HALF - 1; z += 1) {
    const d = Math.hypot(x - wx, z - wz); if (d >= bd || mirrorWhy(side, x, z)) continue;
    if ((G.obj || []).some(o => !o.gone && Math.hypot(o.x - x, o.z - z) < o.r + MIRR + 1.2)) continue;
    bd = d; best = [x, z];
  }
  return best;
}
/* the mirrors nobody was asked about (a battle without the guided deployment) */
function autoDwarfMirrors() {
  for (let side = mirrorsDue(); side; side = mirrorsDue()) { const sp = aiMirrorSpot(side); if (!sp) { G.sides[side].mirrorsUp = MIRRORS; continue; } setDwarfMirror(side, sp[0], sp[1]); }
}
function depPlaceMirror(side, x, z) {
  const D = G.dep; if (!D || D.stage !== 'mirrors' || side !== D.who) return false;
  const why = mirrorWhy(side, x, z); if (why) { flash(`A Dwarven Mirror cannot go there: ${why}.`); return false; }
  setDwarfMirror(side, x, z);
  if (mirrorsDue()) { D.who = mirrorsDue(); refresh(); } else depFinish();
  return true;
}
/* is this model within 6" of a Dwarven Mirror of that side? */
const byDwarfMirror = (m, side) => dwarfMirrors(side).some(o => Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= 6 + 1e-6);
/* an enemy shooting at a model near its own Dwarven Mirror: -1 To Hit */
const mirrorGlare = (t, by) => t.side !== by && byDwarfMirror(t, t.side) ? 1 : 0;
/* End Phase: an enemy touching a mirror that did nothing but move this turn, and that no Magical Power affected, takes it away */
function removeDwarfMirrors() {
  if (!dwarfMirrors().length) return;
  const fought = foughtIds();
  for (const o of dwarfMirrors()) {
    const by = alive(other(o.owner)).find(m => !m.engine && m.on == null && touchProp(m, o) && !m.st.shot && !m.st.shots && !m.st.cast && !m.st.powered && !fought.has(m.id));
    if (by) { o.gone = 1; G.ver++; log(`${nm(by)} takes away a Dwarven Mirror.`, by.side); }
  }
}
function depHint() {
  const D = G.dep, w = D.cur ? D.cur.side : D.who, who = w ? SIDE[w].naam : '';
  if (D.stage === 'objectives') return `Domination: ${who} places objective ${G.obj.length + 1} of 5. Click a spot at least 12″ from the other objectives and 6″ from every table edge.`;
  if (D.stage === 'treasure') return `Spoils of War: ${who} secretly hides a treasure. Click the piece of terrain it lies in; the other player should look away.`;
  if (D.stage === 'mirrors') return `Dwarven Mirrors: ${who} sets down mirror ${(G.sides[D.who].mirrorsUp || 0) + 1} of ${MIRRORS}. Click any spot outside the enemy deployment zone. Friends within 6″ of a mirror are harder to hit.`;
  if (D.stage === 'markers') return markerHint(D);
  if (D.stage === 'zone') return `${who} won the deployment roll-off and picks a deployment zone.`;
  if (D.stage === 'warbands' && D.cur && D.tr && D.cur.side !== G.models[D.tr.hero].side && D.cur.wb === D.tr.wb) return `A Traitor Within: place ${nm(G.models[D.tr.id])} within 6″ of ${nm(G.models[D.tr.hero])}, inside the enemy deployment zone. Press the button when he stands where you want him.`;
  if (D.stage === 'warbands' && D.cur) { const n = depLeft('good').length + depLeft('evil').length - 1; return `${who} deploys the Warband of ${nm(capOf(D.cur.side, D.cur.wb))}: ${zoneWords()}${G.camp ? '' : ' and within 6″ of the Captain'}. Then press Warband placed${n ? ` (${n} more Warband${n > 1 ? 's' : ''} to come)` : ''}.`; }
  return 'Deployment.';
}
function depDone(side, anyway) {
  const D = G.dep; if (!D || !D.cur || D.cur.side !== side) return false;
  const { wb } = D.cur, bad = deployProblems(side, wb); if (bad && !anyway) { flash(bad); return false; }
  D.done[side].push(wb); D.cur = null; D.lim = null; undo = []; sel = null; clearGroup(); G.propSel = null;
  const T = D.tr;
  if (T && !T.done && G.models[T.hero].side === side && G.models[T.hero].wb === wb) {   // now Gríma joins that Warband
    T.done = 1; D.cur = { side: other(side), wb: T.wb }; revealTraitor(G.models[T.id], G.models[T.hero]);
    log(`${nm(G.models[T.id])} slips in among the Warband of ${nm(G.models[T.hero])}.`, other(side)); refresh(); return true;
  }
  if (T && T.done && side !== G.models[T.hero].side && wb === T.wb) side = other(side);   // the turn goes on as if that Warband had just been placed
  D.who = depNext(side);
  if (!depLeft('good').length && !depLeft('evil').length) { depFinish(); return true; }
  depContinue();
  return true;
}
async function depFinish() {
  const D = G.dep; if (!D || D.stage === 'done') return;
  if (D.stage !== 'mirrors' && D.stage !== 'markers') { for (const m of G.models) m.undeployed = 0; D.cur = null; log(arrives() ? 'The table is empty: both armies are on their way.' : 'Both armies are deployed.'); }
  const side = mirrorsDue();
  if (side) { D.stage = 'mirrors'; D.who = side; G.ver++; return refresh(); }
  if (markerDue()) return nextMarker();   // the Campfire and the Livestock of the Three Trolls
  D.stage = 'done'; D.who = null;
  await advance();
}
/* ================= Scenarios: objectives and supply markers ================= */
const OBJR = .5, SUPR = .75;
const scenOf = () => SCENARIOS.find(s => s.id === (G && G.scen)) || SCENARIOS[0];
const zoneDepth = () => G && G.zone != null ? G.zone : 12;   // 0: nobody has a deployment zone (Maelstrom of Battle)
/* how near an objective a model has to be in this scenario; rules that work "in range of an objective" use it too (Matched Play Guide p.15) */
const objRange = () => scenOf().range || 3;
const rangeWords = () => objRange() < 1 ? 'touching' : `within ${objRange()}″ of`;
/* which board edge an army deploys from: +1 is the +z edge (Good's by default), -1 the -z edge; the deployment roll-off can swap them */
const edgeSg = side => (G && G.edge && G.edge[side]) || (side === 'evil' ? -1 : 1);
function setupObjectives() {
  G.camp = scenOf().camp ? { good: [1, 1], evil: [-1, -1] } : null;   // Storm the Camp: the corners
  G.obj = []; G.zone = scenOf().zone || 12;   // armies that arrive during the battle lose it again (armiesWait)
  const free = (x, z, r) => !terrainBlock(x, z, r + .3, 1) && Math.abs(x) <= HALF - 6 && Math.abs(z) <= HALF - 6;
  if (G.scen === 'domination' && G.guide) G.obj.push({ id: 0, kind: 'obj', x: 0, z: 0, r: OBJR });
  else if (G.scen === 'domination') {
    // centre first, then two pairs mirrored through the centre so neither army is favoured
    const pts = [[0, 0]], far = (x, z) => pts.every(([a, b]) => Math.hypot(a - x, b - z) >= 12 + 2 * OBJR);
    for (let k = 0; k < 2; k++) for (let t = 0; t < 400; t++) {
      const x = (Math.random() * 2 - 1) * (HALF - 6), z = (Math.random() * 2 - 1) * (HALF - 6);
      if (!free(x, z, OBJR) || !free(-x, -z, OBJR) || !far(x, z) || !far(-x, -z) || Math.hypot(x, z) < 6.5) continue;
      pts.push([x, z], [-x, -z]); break;
    }
    if (pts.length < 5) pts.splice(1, 9, [-14, 6], [14, -6], [14, 8], [-14, -8]);
    pts.forEach(([x, z], i) => G.obj.push({ id: i, kind: 'obj', x, z, r: OBJR }));
  }
  // Hold Ground: one in the centre. Lead from the Front: the centre and halfway to the middle of the east and west edges
  // Seize the Prizes: the same, each with an Artefact under it. Capture & Control and Stake a Claim: also halfway to the middle of the north and south edges
  // Treasure Hoard: three Artefacts in each half, 18" from the table edge. Clash by Moonlight: one in the centre
  const at = { hold_ground: [[0, 0]], lead_from_the_front: [[0, 0], [-12, 0], [12, 0]], seize_prizes: [[0, 0], [-12, 0], [12, 0]], capture_control: [[0, 0], [0, -12], [12, 0], [0, 12], [-12, 0]], stake_claim: [[0, 0], [0, -12], [12, 0], [0, 12], [-12, 0]],
    treasure_hoard: [[-12, 6], [0, 6], [12, 6], [-12, -6], [0, -6], [12, -6]], clash_moonlight: [[0, 0]] }[G.scen] || [];
  at.forEach(([bx, bz], i) => {
    let x = bx, z = bz;
    for (let k = 1; k < 200 && !free(x, z, OBJR); k++) { const a = k * 2.39996, d = .25 * Math.sqrt(k); x = bx + Math.sin(a) * d; z = bz + Math.cos(a) * d; }
    G.obj.push(Object.assign({ id: i, kind: 'obj', x, z, r: OBJR }, scenOf().arts ? { art: 1, x0: x, z0: z } : {}));
  });
  setupSupplies();
}
/* Destroy the Supplies (p.19): three markers per army along the front of its zone, 12″ from the middle of its own edge and halfway to each side edge */
function setupSupplies() {
  const free = (x, z, r) => !terrainBlock(x, z, r + .3, 1) && Math.abs(x) <= HALF - 6 && Math.abs(z) <= HALF - 6;
  G.obj = (G.obj || []).filter(o => o.kind !== 'supply');
  if (G.scen === 'destroy_supplies') {
    let n = 0;
    for (const side of ['good', 'evil']) {
      const sg = edgeSg(side);
      for (const bx of [-12, 0, 12]) {
        let x = bx, z = sg * 12;
        for (let t = 0; t < 40 && !free(x, z, SUPR); t++) { x = bx + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * .5; }
        G.obj.push({ id: n++, kind: 'supply', side, x, z, r: SUPR, gone: 0 });
      }
    }
  }
}
const objLive = () => (G.obj || []).filter(o => !o.gone && o.carrier == null);   // an Artefact that somebody carries is no marker on the table
function nearObj(o, side, dist) { return alive(side).filter(m => Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= dist + 1e-6); }
/* the Dominant (X) a model has of its own, wherever it is: this also counts when it leaves the table (Reconnoitre) */
function ownDominance(m) {
  let d = 1;
  for (const r of U(m).rules || []) { const k = /^Dominant \((\d+)\)/.exec(r); if (k) d = Math.max(d, +k[1]); }
  if (m.gear.horn) d = Math.max(d, 2);   // War Horn: Dominant (2)
  if (armyOf(m) === 'KD' && ['dwarf_captain', 'dwarf_warrior', 'dwarf_ranger'].includes(m.uid)) d = Math.max(d, 2);   // Steadfast Warriors (Khazad-dûm)
  if (isCav(m) && MOUNTS[m.mount.key].dominant) d = Math.max(d, MOUNTS[m.mount.key].dominant);
  return d;
}
/* Dominant (X): counts as X models near objectives; the highest source counts */
function dominance(m) {
  if (m.engine) return 0;   // a Siege Engine never holds an objective
  let d = ownDominance(m);
  const tw = flag(m, 'twin'); if (tw && alive(m.side).some(o => o.uid === tw && edge(o, m) <= 3)) d = Math.max(d, 2);
  // Wizard's Pupil (Faramir, Minas Tirith): if Faramir's side gave Priority away this turn, Faramir and his Warriors within 3" have Dominant (2)
  if (G.pupil && G.pupil.side === m.side && G.pupil.turn === G.turn) { const fa = alive(m.side).find(o => o.uid === 'faramir'); if (fa && (m === fa || (!isHero(m) && edge(m, fa) <= 3 + 1e-6))) d = Math.max(d, 2); }
  // Protectors of the White Tree (Minas Tirith): within 6" of a friendly Gondor General, this model has Dominant (2)
  const gen = G.models[G.sides[m.side].general]; if (flag(m, 'protectorsTree') && gen && gen.alive && kwHas(gen, 'Gondor') && edge(m, gen) <= 6 + 1e-6) d = Math.max(d, 2);
  if (mGoblin(m) && alive(m.side).some(o => o !== m && flag(o, 'mithrilCrown') && edge(o, m) <= 3)) d = Math.max(d, 2);
  // Doorward of Meduseld (Háma): while Théoden lives, Háma and any Rohan Royal Guard within 6" of him
  if ((flag(m, 'doorward') || (m.uid === 'rohan_guard' && alive(m.side).some(o => flag(o, 'doorward') && edge(o, m) <= 6))) && alive(m.side).some(o => o.uid === 'theoden')) d = Math.max(d, 2);
  if (G.sides[m.side].key === 'FI' && G.sides[m.side].broken) d = Math.max(d, 2);   // Resolute Rohirrim (Fords of Isen)
  if (guardOfBraga(m)) d = Math.max(d, 2);   // Captain of the Guard (Braga)
  if (stoic(m.side)) d = Math.max(d, 2);   // Stoic Defence (Army of Dale)
  if (atDeposit(m)) d = Math.max(d, 2);   // “We’re making a long-term deposit” (Thorin's Company)
  const fire = fireObj(m.side); if (fire && Math.hypot(m.x - fire.x, m.z - fire.z) - m.r - fire.r <= objRange() + 1e-6) d = Math.max(d, 2);
  // "Forth Eorlingas!" (Riders of Théoden): Cavalry Warriors within 3" of Théoden or Éomer
  if (G.sides[m.side].key === 'RT' && isCav(m) && !isHero(m) && alive(m.side).some(o => (o.uid === 'theoden' || o.uid === 'eomer') && edge(o, m) <= 3)) d = Math.max(d, 2);
  if (G.sides[m.side].key === 'MOTW' && !isCav(m) && !isMonster(m) && !flag(m, 'fly') && alive(m.side).some(o => o !== m && isHero(o) && edge(o, m) <= 3)) d = Math.max(d, 2);
  return d + (passOn(m) ? 1 : 0);   // a Passenger is a model of his own
}
/* "Get a fire going": the Objective Marker Uglúk chose, while he is alive and on the battlefield */
function fireObj(side) {
  const sd = G.sides[side]; if (!sd || sd.fire == null) return null;
  if (!alive(side).some(o => o.uid === 'ugluk')) return null;
  return (G.obj || []).find(o => o.id === sd.fire && o.kind === 'obj') || null;
}
function fireOK(m) {
  if (!m || !m.alive || m.uid !== 'ugluk' || armyOf(m) !== 'US' || G.sides[m.side].fire != null) return null;
  if (G.phase !== 'move' || m.side !== G.active || engaged(m) || m.fx.transfix) return null;
  if (m.st.act === 2 && !m.st.moved) return null;
  if (m.st.act !== 2 && G.cur !== m.id && canActivate(m, true)) return null;
  return objLive().find(o => o.kind === 'obj' && onObj(m, o)) || null;
}
async function getFire(m) {
  const o = fireOK(m); if (!o) return false;
  if (m.st.act !== 2 && G.cur !== m.id && !await beginActivation(m)) return false;
  G.sides[m.side].fire = o.id; G.ver++;
  log(`“Get a fire going”: ${nm(m)} claims an objective. While he lives, friendly models ${rangeWords()} it count as two (Dominant (2)).`, m.side);
  refresh(); return true;
}
/* Sheer Dominance: while Smaug is in range of an objective the enemy counts as having no models there */
const holdsAll = (o, side, dist) => !!G.sides[side] && (G.sides[side].key === 'DS' && nearObj(o, side, dist).some(m => flag(m, 'smaug')) || hoardHas(side, 'presence') && nearObj(o, side, 3).some(m => U(m).flags.campTroll));   // Dominant presence (The Three Trolls) is the same, always within 3"
const sheer = (o, side, dist) => holdsAll(o, side, dist) && !holdsAll(o, other(side), dist);   // with such a model on both sides neither has the effect
const objCount = (o, side, dist) => sheer(o, other(side), dist) ? 0 : Math.max(nearObj(o, side, dist).reduce((n, m) => n + dominance(m), 0) + stashNear(o, side, dist), sheer(o, side, dist) ? 1 : 0);
/* within range of an Objective or Supply Marker */
const byObjective = m => objLive().some(o => (o.kind === 'obj' || o.kind === 'supply') && Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= objRange() + 1e-6);
const onObj = (m, o) => Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= .12;
function objPoints(f, e) { if (!f) return 0; if (!e) return 3; if (f >= 2 * e) return 2; return f > e ? 1 : 0; }
function objHolder(o) { if (G.scen === 'capture_control') return o.own || null; if (o.carrier != null) return armySide(G.models[o.carrier]); const lead = G.scen === 'lead_from_the_front', n = s => lead ? leadPoints(o, s) : objCount(o, s, objRange()), g = n('good'), e = n('evil'); return g > e ? 'good' : e > g ? 'evil' : null; }
const fightingIds = () => new Set(G.fights.flatMap(f => f.good.concat(f.evil, f.sup.good, f.sup.evil)));
function canBurn(m, ids) { return m.alive && G.fx.gale !== m.side && G.fx.thunder !== m.side && !m.prone && !m.st.cast && !m.st.shot && !m.st.shots && !m.st.noMove && !m.st.knocked && !m.st.hexed && !m.fx.transfix && !m.st.compelled && !engaged(m) && !(ids || fightingIds()).has(m.id); }
async function burnSupplies() {
  if (G.scen !== 'destroy_supplies') return;
  const ids = fightingIds();
  for (const o of objLive()) {
    const who = alive(other(o.side)).find(m => onObj(m, o) && canBurn(m, ids)); if (!who) continue;
    o.gone = 1; o.by = who.side; G.ver++; unmask(who, 'burns the supplies');
    log(`${nm(who)} sets a Supply Marker of ${SIDE[o.side].naam} on fire.`, who.side);
    tray('End Phase · supplies', [{ label: 'Supply Marker destroyed', side: who.side, dice: [], ok: true, res: nm(who) }]);
  }
}
function objStatus() {
  const chips = (t, f) => `${t} <span class="chip good">${f('good')}</span> <span class="chip evil">${f('evil')}</span>`;
  if (G.scen === 'reconnoitre') return chips('Escaped', escapedN);
  if (G.scen === 'hold_ground') return chips('Centre', s => objCount(G.obj[0], s, objRange()));
  if (G.scen === 'lead_from_the_front') return chips('Objectives', s => G.obj.reduce((n, o) => n + leadPoints(o, s), 0));
  if (SCENBAR[G.scen]) return chips(...SCENBAR[G.scen]);
  if (!G.obj || !G.obj.length) return '';
  if (G.scen === 'domination') { const p = { good: 0, evil: 0 }; for (const o of G.obj) for (const s of ['good', 'evil']) p[s] += objPoints(objCount(o, s, 3), objCount(o, other(s), 3)); return `Objectives <span class="chip good">${p.good}</span> <span class="chip evil">${p.evil}</span>`; }
  const left = s => G.obj.filter(o => o.side === s && !o.gone).length;
  return `Supplies <span class="chip good">${left('good')}/3</span> <span class="chip evil">${left('evil')}/3</span>`;
}
function objTip(o) {
  if (o.kind === 'mirror') return o.gone ? 'The shattered Mirror of Galadriel' : `Mirror of Galadriel · Defence 8 · ${o.w}/3 Wounds · +1 to Priority if Galadriel or Celeborn touches it; in the End Phase one Hero within 6″ regains all Fate${G.phase === 'deploy' && mine(o.owner) ? ' · click it to move it' : ''}`;
  if (o.kind === 'dwarfMirror') return 'Dwarven Mirror · enemies who shoot at a friend within 6″ of it have -1 To Hit; Orcs, Goblins and Cave Dwellers within 6″ have -1 on Courage Tests · an enemy that only moves up to it removes it';
  if (o.kind === 'campfire') return `The Campfire · Trolls within ${hoardHas(o.owner, 'warmfire') ? 18 : 6}″ treat it as a banner, are Resistant to Magic and have +1 on Courage Tests`;
  if (o.kind === 'livestock') return 'Tasty Livestock · in his Activation a Troll within 3″ may eat it and regain a Wound';
  if (o.kind === 'stash') return 'Stash Marker · counts as one friendly Warrior for an objective in range · an enemy that only moves up to it takes it away';
  if (o.kind === 'unholy') return o.gone ? '' : `Marker of ${nm(G.models[o.mid])} · Unholy Resurrection: on a 3+ in the next Priority Phase he returns within 3″ of it · no model may stand here`;
  if (o.kind === 'shards') return o.gone ? 'Isildur carries the shards of Narsil' : 'The shards of Narsil · Isildur takes them up by moving into contact: +1 To Wound with Strikes';
  if (o.kind === 'obj' && G.scen === 'lead_from_the_front') { const who = s => leadHeroes(o, s).map(m => `${nm(m)} (${TIERS[m.tier || 'minor'].naam})`).join(', ') || 'no Hero'; return `Objective · Heroes within 3″: Good ${who('good')}; Evil ${who('evil')}`; }
  const g = objCount(o, 'good', objRange()), e = objCount(o, 'evil', objRange());
  if (o.art) return o.gone ? '' : o.carrier != null ? `${ART(o)} · carried by ${nm(G.models[o.carrier])}` : `${ART(o)} · ${o.found ? 'loose: whoever touches it on his way takes it (not Cavalry)' : 'buried: an Infantry model that ends its Move touching it may try to free it (Intelligence Test)'} · within 3″: Good ${g}, Evil ${e}`;
  if (G.scen === 'capture_control') return `Objective · ${o.own ? `controlled by ${SIDE[o.own].naam}` : 'neutral'} · touching it: Good ${g}, Evil ${e}`;
  if (o.kind === 'obj') return `Objective · within ${objRange()}″: Good ${g}, Evil ${e}`;
  if (o.gone) return `Supplies of ${SIDE[o.side].naam} · burnt`;
  return `Supplies of ${SIDE[o.side].naam} · within 3″: Good ${g}, Evil ${e}`;
}
