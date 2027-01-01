/* War Table – rules engine, part 14 of 16: mouse, touch and keys, and the render loop. The parts share their names and load in this order (index.html). */
/* ================= Input ================= */
const pickRay = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e) {
  const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); pickRay.setFromCamera(ndc, camera);
  const hm = pickRay.intersectObjects(hitMeshes.filter(h => G.models[h.userData.mid] && G.models[h.userData.mid].alive && !hiddenM(G.models[h.userData.mid])), false)[0], g = pickRay.intersectObjects([ground, ...topMeshes], false)[0];
  return { model: hm ? G.models[hm.object.userData.mid] : null, pt: g ? g.point : null };
}
function select(id) { sel = id; clearPrev(); refresh(); }
async function click(e) {
  if (!G) return;
  if (G.placeW || G.vinePick) {   // the Watcher rises, or a Vine Marker goes, where its player clicks
    const { pt } = pick(e); if (!pt) return;
    if (isGuest()) return NET.send({ t: 'click', mid: null, pt: { x: pt.x, y: pt.y, z: pt.z }, shift: false });
    return clickAt(null, pt, false);
  }
  if (busy && !G.backPick) return;
  const { model, pt } = pick(e);
  if (tool === 'measure') { if (!pt) return; if (!meas.a || meas.b) meas = { a: pt.clone(), b: null }; else meas.b = pt.clone(); drawMeasure(pt); return; }
  if (isGuest()) {
    if (G.phase === 'over' || blocked()) { if (model) { sel = model.id; NETX.lookSel = model.id; clearPrev(); refresh(); } return; }
    NETX.lookSel = null;
    return NET.send({ t: 'click', mid: model ? model.id : null, pt: pt ? { x: pt.x, y: pt.y, z: pt.z } : null, shift: !!e.shiftKey || groupMode });
  }
  return clickAt(model, pt, !!e.shiftKey || groupMode);
}
async function clickAt(model, pt, shift) {
  if (G.dismount != null) { const d = G.models[G.dismount]; if (!d || !canDismount(d)) G.dismount = null; else { if (pt && mine(d.side) && !busy) await doDismount(d, pt.x, pt.z); return; } }
  if (G.placeW) { if (pt && mine(G.placeW.who || G.models[G.placeW.id].side)) clickWatcher(pt); return; }
  if (G.vinePick) { if (pt && mine(G.models[G.vinePick.caster].side)) clickVine(pt); return; }
  if (G.backPick) {   // a Back Away the losing player makes by hand after a Duel. Checked before blocked(): the NPC can hold the
    // priority in the Fight Phase, which closes the board for every other click, but not this one
    const b = G.backPick, bm = G.models[b.id];
    if (!bm || !mine(bm.side) || !pt) return;
    // the player points the way: the legal line nearest to the direction of the tap is taken (within 60°)
    const ang = (x, z) => Math.atan2(x - bm.x, z - bm.z), a0 = ang(pt.x, pt.z);
    const off = c => { let d = Math.abs(ang(c.x, c.z) - a0) % (2 * Math.PI); return Math.min(d, 2 * Math.PI - d); };
    let best = null, bd = 1e9;
    for (const c of b.all) { const d = off(c); if (d < bd) { bd = d; best = c; } }
    if (!best || Math.hypot(pt.x - bm.x, pt.z - bm.z) < .25) return flash(`Tap beside ${nm(bm)}, on the gold band, to choose where it backs away.`);
    if (bd > BACKTAP) return flash(`${nm(bm)} cannot Back Away in that direction: tap on the gold band.`);
    G.backPick = null; syncBackPick(); netSnapSoon(); b.res(best); return;
  }
  if (G.phase === 'over' || blocked()) { if (model) select(model.id); return; }
  if (questionOpen()) { if (model) select(model.id); return flash(ANSWER_FIRST); }   // looking at a model is fine, starting something is not
  if (G.lightning && pt) { if (!mine('evil')) return; return doLightning(pt); }
  if (G.compel && pt) { if (!mine(G.models[G.compel.caster].side)) return; return doCompel(pt.x, pt.z); }
  if (G.pick && !mine(G.models[G.pick.caster].side)) return;
  if (G.pick && G.pick.key.startsWith('song_') && model) { const c = G.models[G.pick.caster], k = G.pick.key.slice(5), why = songTarget(c, k, model); if (why) return flash(why); return singSong(c, k, model); }
  if (G.pick && G.pick.key === 'screech' && model) { const c = G.models[G.pick.caster], why = canTarget(c, 'transfix', model); if (why) return flash(`${nm(model)}: ${why}.`); return screech(c, model); }
  if (G.pick && G.pick.key === 'lore' && model) { const c = G.models[G.pick.caster], why = loreTarget(c, model); if (why) return flash(why[0].toUpperCase() + why.slice(1) + '.'); return loremaster(c, model); }
  if (G.pick) {
    if (!model) return flash('Click a model as the target.');
    const c = G.models[G.pick.caster], why = canTarget(c, G.pick.key, model);
    if (why) return flash(why[0].toUpperCase() + why.slice(1) + '.');
    const pk = G.pick; return castResolve(c, pk.key, pk.cv, pk.nd, model);
  }
  const s = selM();
  if (G.phase === 'deploy' && G.dep && G.dep.stage === 'objectives') {
    if (!mine(G.dep.who)) return;
    if (pt && !model) return depPlaceObj(G.dep.who, pt.x, pt.z);
    return;
  }
  if (G.phase === 'deploy' && G.dep && G.dep.stage === 'treasure') { if (mine(G.dep.who) && pt) return depHide(pt.x, pt.z); return; }
  if (G.phase === 'deploy' && G.dep && G.dep.stage === 'mirrors') { if (mine(G.dep.who) && pt && !model) return depPlaceMirror(G.dep.who, pt.x, pt.z); return; }
  if (G.phase === 'deploy' && G.dep && G.dep.stage === 'markers') { if (mine(G.dep.who) && pt && !model) return depPlaceMarker(G.dep.who, pt.x, pt.z); return; }
  if (G.phase === 'deploy' && G.dep && model && mine(model.side) && !canDeployNow(model)) return flash(G.dep.cur && G.dep.cur.side === model.side ? `Only the Warband of ${nm(capOf(G.dep.cur.side, G.dep.cur.wb))} is being deployed now; the others are already placed.` : 'Wait: it is the other army’s turn to deploy.');
  if (G.phase === 'deploy') {
    const prop = !model && pt ? liveProps().find(o => o.owner && mine(o.owner) && (!G.dep || (G.dep.cur && G.dep.cur.side === o.owner && !propHidden(o))) && Math.hypot(pt.x - o.x, pt.z - o.z) <= o.r + .2) : null;
    if (prop && !prop.carried) { G.propSel = prop.id; sel = null; clearGroup(); flash(prop.kind === 'drum' ? 'The Drum: click where it should stand, within 1″ of one of its Drummers.' : prop.kind === 'nest' ? 'The Nest: click anywhere on the table to set it down.' : 'The Mirror: click where it should stand, within 6″ of Galadriel.'); G.ver++; return refresh(); }
    if (G.propSel != null && pt && !model) { const o = liveProps().find(q => q.id === G.propSel); G.propSel = null; if (o) return o.kind === 'drum' ? moveDrum(o, pt.x, pt.z) : o.kind === 'nest' ? moveNest(o, pt.x, pt.z) : moveMirror(o, pt.x, pt.z); }
    if (model) G.propSel = null;
    if (model && shift && mine(model.side)) return toggleGroup(model);
    if (model && mine(model.side)) { if (group.size && !group.has(model.id)) clearGroup(); return select(model.id); }
    if (s && pt && mine(s.side) && !model && canDeployNow(s)) return group.size > 1 && group.has(s.id) && groupList().length > 1 ? groupDeploy(pt.x, pt.z) : (pt = besideFriend(s, pt), deployMove(s, pt.x, pt.z));
    return select(model ? model.id : null);
  }
  if (G.hcMove) {
    if (model && G.hcMove.ids.includes(model.id)) return select(model.id);
    if (s && G.hcMove.ids.includes(s.id) && mine(s.side)) {
      if (model && model.side !== s.side) return hcMoveTo(s, 0, 0, model);
      const sn = !model ? snapTarget(s, pt) : null;   // a click just beside an enemy charges it, as in the Move Phase
      if (sn && sn.kind === 'charge') return hcMoveTo(s, 0, 0, sn.o);
      if (pt) return hcMoveTo(s, pt.x, pt.z);
    }
    return;
  }
  if (model && shift && G.phase === 'move' && mine(model.side)) return toggleGroup(model);
  if (G.phase === 'move' && s && s.alive && s.st.lug != null && s.side === G.active && mine(s.side) && !model && pt) return doLug(G.models[s.st.lug], lugTeam(s), pt.x, pt.z);
  if (G.phase === 'move' && s && s.alive && s.engine && s.side === G.active && mine(s.side) && !model && pt) return engineOrder(s, pt.x, pt.z);
  if (G.phase === 'move' && s && s.alive && s.side === G.active && mine(s.side) && canDrive(s) && ((model && model.side !== s.side) || (!model && pt))) return chariotOrder(s, model, pt);
  if (G.phase === 'move' && s && s.alive && flag(s, 'warBeast') && s.side === G.active && mine(s.side) && !s.st.moved && (!canActivate(s) || G.cur === s.id) && ((model && model.side !== s.side) || (!model && pt))) { const p = model || pt; return doTrample(s, p.x, p.z); }
  if (model) {
    if (group.size && !group.has(model.id)) clearGroup();
    if (s && s.alive && model.side !== s.side && s.side === G.active && mine(s.side)) {
      if (G.phase === 'move' && (!canActivate(s) || G.cur === s.id) && !s.st.moved && !s.prone) {
        if (seesToCharge(s, model) && chargeSpot(s, model, pt)) return doCharge(s, model, false, pt);
        flash(seesToCharge(s, model) ? `${nm(model)} is out of reach.` : `${nm(s)} cannot see ${nm(model)}.`); return select(model.id);
      }
      if (G.phase === 'shoot' && !canShoot(s)) { const i = shotInfo(s, model); if (!i.err) return doShoot(s, model); flash('Cannot shoot: ' + i.err); return select(model.id); }
    }
    if (s && s.alive && model.side === s.side && model !== s && s.side === G.active && mine(s.side) && G.phase === 'move' && (!canActivate(s) || G.cur === s.id) && !s.st.moved && canSpear(s) && inSupportLine(s, model)) {
      if (supportBar(s, model)) { flash(`${supportBar(s, model)}.`); return; }
      if (supportSpot(s, model, pt)) return doSupport(s, model, false, pt);
      flash(`${nm(s)} cannot reach a free spot behind ${nm(model)}.`); return;
    }
    if (G.phase === 'fight' && mine(G.priority)) { const f = G.fights.find(f => !f.done && (f.good.includes(model.id) || f.evil.includes(model.id))); if (f) return openCombat(f); }
    return select(model.id);
  }
  if (pt && s && s.alive && G.phase === 'move' && s.side === G.active && mine(s.side) && group.size > 1 && group.has(s.id) && groupList().length > 1) return groupMove(pt.x, pt.z);
  if (pt && s && s.alive && G.phase === 'move' && s.side === G.active && mine(s.side)) {
    const sn = !s.st.moved && (!canActivate(s) || G.cur === s.id) ? snapTarget(s, pt) : null;
    if (sn && sn.kind === 'charge' && seesToCharge(s, sn.o) && chargeSpot(s, sn.o, pt)) return doCharge(s, sn.o, false, pt);
    if (sn && sn.kind === 'support' && supportSpot(s, sn.o, pt)) return doSupport(s, sn.o, false, pt);
    if (!s.st.moved && (!canActivate(s) || G.cur === s.id)) pt = besideFriend(s, pt);
    return doMove(s, pt.x, pt.z);
  }
  clearGroup(); select(null);
}
function deployMove(m, x, z) {
  if (m.on != null) m = G.models[m.on];
  if (!G.camp && m.engine && !isCharge(m) && HALF - Math.abs(z) + m.r > 6 + 1e-6) return flash('A Siege Engine is deployed wholly within 6″ of your table edge.');
  if (!inZone(zoneSide(m), x, z, m.r)) return flash(zoneWhy(zoneSide(m), x, z, m.r));
  if (blockedAt(x, z, m)) return flash('There is no room there.');
  const cap = G.models.find(o => o.side === m.side && o.wb === m.wb && o.captain);
  // a War Beast's Commander rides it: his warband deploys round the Beast (within 12" of the Royal War Mûmak: High King of the South)
  const ref = cap.on != null && G.models[cap.on] ? G.models[cap.on] : cap, rng = cap.on != null ? U(cap).outside || 6 : 6;
  if (!G.camp && !m.gun && cap !== m && ref !== m && Math.hypot(x - ref.x, z - ref.z) - ref.r - m.r > rng) return flash(`Must stand within ${rng}″ of ${nm(ref)}.`);
  if (!G.camp && cap === m) { const far = G.models.find(o => o.side === m.side && o.wb === m.wb && o !== m && !o.gun && Math.hypot(o.x - x, o.z - z) - o.r - m.r > 6); if (far) flash(`Careful: ${nm(far)} would then be more than 6″ from the Captain.`); }
  undo.push({ deploy: 1, id: m.id, x: m.x, z: m.z, clean: 1 });
  m.x = x; m.z = z; G.ver++; snap(m); for (const o of ridersOf(m)) snap(o); afterAction();
}
let lastHover = 0;
function hover(e) {
  if (!G) return;
  const now = performance.now(); if (now - lastHover < 40) return; lastHover = now;
  const { model, pt } = pick(e); clearG(prevG); $('tip').hidden = true;
  const nh = model ? model.id : null; if (nh !== hov) { hov = nh; updateRings(); }
  if (tool === 'measure') { if (meas.a && !meas.b && pt) { drawMeasure(pt); tipShow(e, fmt(Math.hypot(pt.x - meas.a.x, pt.z - meas.a.z))); } return; }
  if (G.placeW && G.placeW.arrive && pt && mine(G.placeW.who)) return hoverArrive(e, pt);
  if (G.placeW && G.placeW.spot && pt && mine(G.placeW.who)) return hoverSpot(e, pt);
  if (busy || blocked()) return;
  if (G.lightning && pt) { const near = alive('evil').find(o => Math.hypot(o.x - pt.x, o.z - pt.z) - o.r < 12); prevG.add(loop3(pt.x, pt.z, 2, near ? 0xd8432f : 0xdfeaff, .9)); return tipShow(e, near ? `too close to ${nm(near)}` : 'lightning here', !!near); }
  if (G.compel && pt) { const t = G.models[G.compel.target], full = G.compel.full, p = findPath(t, pt.x, pt.z, full ? 'move' : 'charge'), half = full === 3 ? moveBudget(t) : full ? S(t).mv : Math.ceil(S(t).mv / 2), bad = p.err || p.cost > half; if (p.pts) prevG.add(line3(groundLine(p.pts), bad ? 0xd8432f : 0x9fb8ff)); prevG.add(ghost(t, pt.x, pt.z, !bad)); return tipShow(e, p.err ? p.err : fmt(p.cost) + ' / ' + fmt(half), !!bad); }
  if (G.pick && model) { const c = G.models[G.pick.caster], why = G.pick.key === 'lore' ? loreTarget(c, model) : G.pick.key.startsWith('song_') ? songTarget(c, G.pick.key.slice(5), model) : canTarget(c, G.pick.key === 'screech' ? 'transfix' : G.pick.key, model); return tipShow(e, `${nm(model)} · ${fmt(edge(c, model))}${why ? ' · ' + why : ''}`, !!why); }
  const s = selM();
  if (G.phase === 'deploy' && G.dep && G.dep.stage === 'objectives' && pt && !model && mine(G.dep.who)) { const why = objSpotWhy(pt.x, pt.z); prevG.add(loop3(pt.x, pt.z, OBJR + .1, why ? 0xd8432f : 0xf3e3b5, .95)); prevG.add(loop3(pt.x, pt.z, OBJR + 3, why ? 0xd8432f : 0xf3e3b5, .35)); return tipShow(e, why ? `Not here: ${why}` : `Place objective ${G.obj.length + 1} here`, !!why); }
  if (G.phase === 'deploy' && G.dep && G.dep.stage === 'treasure' && pt && mine(G.dep.who)) {
    const p = pieceAt(pt.x, pt.z); if (!p) return tipShow(e, 'Point at a piece of terrain', true);
    const box = (x0, z0, x1, z1) => prevG.add(line3([[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]].map(([x, z]) => new V(x, heightAt(x, z) + .1, z)), 0xf0c050, .95));
    for (const s of p.parts) if (s.r) prevG.add(loop3(s.x0, s.z0, s.r + .1, 0xf0c050, .95)); else box(s.x0 - .1, s.z0 - .1, s.x1 + .1, s.z1 + .1);
    return tipShow(e, `Hide the treasure in ${pieceName(p, 1)}`, false);
  }
  if (G.phase === 'deploy' && G.dep && G.dep.stage === 'mirrors' && pt && !model && mine(G.dep.who)) { const why = mirrorWhy(G.dep.who, pt.x, pt.z); prevG.add(loop3(pt.x, pt.z, MIRR, why ? 0xd8432f : 0xf3e3b5, .95)); prevG.add(loop3(pt.x, pt.z, MIRR + 6, why ? 0xd8432f : 0xf3e3b5, .35)); return tipShow(e, why ? `Not here: ${why}` : 'Set a Dwarven Mirror down here', !!why); }
  if (G.phase === 'deploy' && G.dep && G.dep.stage === 'markers' && pt && !model && mine(G.dep.who)) { const fire = G.dep.mk === 'campfire', why = markerWhy(G.dep.mk, G.dep.who, pt.x, pt.z), c = why ? 0xd8432f : 0xf3e3b5, r = fire ? FIRER : MARKR; prevG.add(loop3(pt.x, pt.z, r, c, .95)); prevG.add(loop3(pt.x, pt.z, r + (fire ? hoardHas(G.dep.who, 'warmfire') ? 18 : 6 : 3), c, .35)); return tipShow(e, why ? `Not here: ${why}` : fire ? 'Light the Campfire here' : 'Set the Livestock down here', !!why); }
  if (G.phase === 'deploy' && pt && !model && G.propSel != null) { const o = liveProps().find(q => q.id === G.propSel); if (o && o.kind === 'drum') { const ok = crewOf(o).some(c => Math.hypot(pt.x - c.x, pt.z - c.z) - o.r - c.r <= 1); return tipShow(e, ok ? 'Set the Drum down here' : 'More than 1″ from its Drummers', !ok); } if (o && o.kind === 'nest') return tipShow(e, 'Set the Nest down here', false); if (o) { const gal = alive(o.owner).find(m => m.gear.mirror), ok = !gal || Math.hypot(pt.x - gal.x, pt.z - gal.z) - o.r - gal.r <= 6; return tipShow(e, ok ? 'Set the Mirror down here' : 'More than 6″ from Galadriel', !ok); } }
  if ((!s || !s.alive || !mine(s.side)) && pt && !model && (G.obj || G.props)) { const o = (G.obj || []).concat(G.props || []).find(q => Math.hypot(q.x - pt.x, q.z - pt.z) <= q.r + .4); if (o) return tipShow(e, objTip(o)); }
  if (!s || !s.alive || !mine(s.side)) return;
  if (G.phase === 'deploy' && pt && !model) {
    if (group.size > 1 && group.has(s.id) && groupList().length > 1) { const [cx, cz] = gCen(), dx = pt.x - cx, dz = pt.z - cz; for (const m of groupList()) { const x = m.x + dx, z = m.z + dz; prevG.add(ghost(m, x, z, inZone(m.side, x, z, m.r) && !terrainBlock(x, z, m.r))); } return tipShow(e, `Place the group of ${groupList().length}`); }
    const q = besideFriend(s, pt), ok = inZone(s.side, q.x, q.z, s.r) && !blockedAt(q.x, q.z, s); prevG.add(ghost(s, q.x, q.z, ok)); return;
  }
  if (G.hcMove && G.hcMove.ids.includes(s.id)) {
    // the same picture as in the Move Phase: the path, a ghost of the model where it ends, or the charge it makes
    const lim = hcMv(s), sn = !model ? snapTarget(s, pt) : null;
    const chargeT = model && model.side !== s.side ? model : sn && sn.kind === 'charge' ? sn.o : null;
    if (chargeT) {
      const sees = seesToCharge(s, chargeT), c = sees ? chargeSpot(s, chargeT, pt) : null, ok = !!c && c.cost <= lim + 1e-6;
      if (c) prevG.add(line3(groundLine(c.pts), ok ? 0xffc760 : 0xd8432f), ghost(s, c.x, c.z, ok), loop3(chargeT.x, chargeT.z, chargeT.r + .08, 0xffc760, .9));
      tipShow(e, !sees ? 'No line of sight: cannot charge' : !c ? `${nm(chargeT)} is out of reach for a charge` : `Charge ${nm(chargeT)} · ${fmt(c.cost)} / ${fmt(lim)}`, !ok);
    } else if (pt && !model) {
      const p = findPath(s, pt.x, pt.z, 'move'), bad = !!p.err || p.cost > lim + 1e-6;
      if (p.pts) prevG.add(line3(groundLine(p.pts), bad ? 0xd8432f : 0xf3e3b5));
      prevG.add(ghost(s, pt.x, pt.z, !bad));
      tipShow(e, p.err || fmt(p.cost) + ' / ' + fmt(lim), bad);
    }
    return;
  }
  if (s.side !== G.active) return;
  if (G.phase === 'move' && group.size > 1 && group.has(s.id) && groupList().length > 1 && pt && !model) {
    const [cx, cz] = gCen(), plan = groupPlan(pt.x - cx, pt.z - cz, false);
    let n = 0, short = 0;
    for (const p of plan) { prevG.add(ghost(p.m, p.x, p.z, p.k > 0)); if (p.k) { n++; if (p.k < 1) short++; prevG.add(line3(groundLine([[p.m.x, p.m.z], [p.x, p.z]]), p.k === 1 ? 0xf3e3b5 : 0xffc760, .7)); } }
    return tipShow(e, `Group move · ${n} of ${plan.length} models · ${fmt(Math.hypot(pt.x - cx, pt.z - cz))}${short ? ` · ${short} fall short` : ''}${n < plan.length ? ` · ${plan.length - n} stay` : ''}`, n === 0);
  }
  if (G.phase === 'move' && canDrive(s) && (pt || model) && !(model && model.side === s.side)) {   // a Chariot: the way it drives, and whom it hits
    const p = chariotPath(s, ...chariotAim(model, pt)), who = p.met.map(h => G.models[h.id]), bad = who.some(o => o.side === s.side) || OBSTACLES.includes(p.why);
    prevG.add(line3(groundLine(p.pts), bad ? 0xd8432f : 0xffc760), ghost(s, p.x, p.z, !bad)); for (const o of who) prevG.add(loop3(o.x, o.z, o.r + .08, o.side === s.side ? 0xd8432f : 0xffc760, .9));
    return tipShow(e, `Chariot Charge · ${fmt(p.dist)} / ${fmt(moveBudget(s))}${who.length ? ' · Impact Hits on ' + who.map(nm).join(', ') : ''}${p.why && p.why !== 'edge' ? ` · stops at the ${p.why}` : ''}${p.rough ? ' · Difficult Terrain: a Wound on a 1' : ''}`, bad);
  }
  if (G.phase === 'move' && s.st.lug != null && !s.st.moved && !model && pt) {   // carrying the Demolition Charge: where it and its carriers end
    const c = G.models[s.st.lug], p = lugPlan(c, lugTeam(s), pt.x, pt.z), bad = !!p.err;
    prevG.add(ghost(c, pt.x, pt.z, !bad)); if (!bad) for (const w of p.spots) prevG.add(line3(groundLine(w.pts), 0xf3e3b5), ghost(w.m, w.x, w.z, true));
    return tipShow(e, p.err || `Carry the Charge here · ${fmt(Math.max(...p.spots.map(w => w.cost)))} / ${fmt(p.budget)}`, bad);
  }
  if (G.phase === 'move' && (!canActivate(s) || G.cur === s.id) && !s.st.moved) {
    const sn = !model ? snapTarget(s, pt) : null;
    const chargeT = model && model.side !== s.side ? model : sn && sn.kind === 'charge' ? sn.o : null;
    const supT = model && model.side === s.side && model !== s && canSpear(s) && inSupportLine(s, model) ? model : sn && sn.kind === 'support' ? sn.o : null;
    if (chargeT) {
      const sees = seesToCharge(s, chargeT), c = sees ? chargeSpot(s, chargeT, pt) : null;
      if (c) { prevG.add(line3(groundLine(c.pts), 0xffc760), ghost(s, c.x, c.z, true), loop3(chargeT.x, chargeT.z, chargeT.r + .08, 0xffc760, .9)); for (const o of c.also) prevG.add(loop3(o.x, o.z, o.r + .08, 0xffc760, .9)); tipShow(e, `Charge ${nm(chargeT)}${c.also.length ? ' and ' + c.also.map(nm).join(' and ') : ''} · ${fmt(c.cost)}${c.over ? ' · over the barrier: he defends' : ''}${!skipsTests(s) && crossings(s, c.pts).length ? ' · Jump or Climb Test' : ''}${terrorOf(chargeT, s) ? ' · Terror test' : ''}`); }
      else tipShow(e, sees ? `${nm(chargeT)} is out of reach for a charge` : 'No line of sight: cannot charge', true);
    } else if (supT) {
      const c = supportSpot(s, supT, pt);
      if (c) { prevG.add(line3(groundLine(c.pts), 0x9fe08a), ghost(s, c.x, c.z, true), loop3(supT.x, supT.z, supT.r + .08, 0x9fe08a, .9)); tipShow(e, `Support ${nm(supT)} with the spear · ${fmt(c.cost)}`); }
      else tipShow(e, supportBar(s, supT) || `No free spot behind ${nm(supT)} within reach`, true);
    } else if (pt && !model) {
      const q = besideFriend(s, pt), p = findPath(s, q.x, q.z, 'move'), b = moveBudget(s), t = !p.err ? endTether(s, q.x, q.z) : '', bad = p.err || p.cost > b + 1e-6 || t;
      if (p.pts) prevG.add(line3(groundLine(p.pts), bad ? 0xd8432f : 0xf3e3b5));
      prevG.add(ghost(s, q.x, q.z, !bad));
      const cr = p.pts && !skipsTests(s) ? crossings(s, p.pts) : [], jump = cr.length ? (cr[0].kind === 'climb' ? 'Climb Test' : 'Jump Test') : '';
      const Wb = s.gear.missile && MISSILES[s.gear.missile], noShot = Wb && (Wb.bow || Wb.sling) && !p.err && p.cost > S(s).mv / 2 + 1e-6;
      tipShow(e, p.err ? p.err : `${fmt(p.cost)} / ${fmt(b)}${noShot ? ' · cannot shoot after this' : Wb && (Wb.bow || Wb.sling) ? ' · can still shoot' : ''}${t ? ' · ' + t : ''}${jump ? ' · ' + jump : ''}${p.pts && (() => { const a = p.pts.map(q => areaAt(q[0], q[1])).find(a => a && costMul(s, a.x, a.z) !== 1); return a ? ` · ${a.kind === 'wood' ? 'woods count' : TERRAIN_NAME[a.kind] + ' counts'} double` : ''; })()}`, !!bad);
    }
  }
  if (G.phase === 'shoot' && !canShoot(s) && model && model.side !== s.side) {
    const i = shotInfo(s, model);
    for (const r of i.l.rays) prevG.add(line3([r.from, r.to], r.ok ? 0x9fe08a : 0xd8432f, .85));
    const n = i.l.pieces.length + i.inway.length;
    for (const o of i.inway) prevG.add(loop3(o.x, o.z, o.r + .1, 0xffa040, .95));
    tipShow(e, i.err ? i.err : `${fmt(i.r)} · visible ${i.l.vis}/${i.l.total} · ${n ? `${n} In The Way test${n > 1 ? 's' : ''}: ${i.l.pieces.map(p => p.label).concat(i.inway.map(nm)).join(', ')}` : 'clear shot'}${isCav(model) ? (MOUNTS[model.mount.key].monster ? ' · then 5+ rider, 1-4 mount' : ' · then 4+ rider, 1-3 mount') : ''}`, !!i.err);
  }
}
function drawMeasure(pt) {
  clearG(measG); if (!meas.a) return; const b = meas.b || pt;
  measG.add(line3(groundLine([[meas.a.x, meas.a.z], [b.x, b.z]]), 0xfff3c4));
  for (const q of [meas.a, b]) { const s = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff3c4 })); s.position.set(q.x, q.y + .12, q.z); measG.add(s); }
  if (meas.b) flash('Measured: ' + fmt(Math.hypot(b.x - meas.a.x, b.z - meas.a.z)));
}
let down = null; const look = { yaw: 0, pitch: 0, drag: null, save: null, id: null };
let box = null;
addEventListener('pointerdown', e => {
  if (e.target !== cv || !(e.shiftKey || groupMode) || !G || !(G.phase === 'move' || G.phase === 'deploy') || busy || blocked() || (G.phase === 'move' && !mine(G.active)) || tool) return;
  controls.enabled = false; box = { x: e.clientX, y: e.clientY, el: null };
}, true);
addEventListener('pointermove', e => {
  if (!box) return;
  if (!box.el && Math.hypot(e.clientX - box.x, e.clientY - box.y) > 7) { box.el = document.createElement('div'); box.el.id = 'selbox'; document.body.appendChild(box.el); }
  if (box.el) Object.assign(box.el.style, { left: Math.min(box.x, e.clientX) + 'px', top: Math.min(box.y, e.clientY) + 'px', width: Math.abs(e.clientX - box.x) + 'px', height: Math.abs(e.clientY - box.y) + 'px' });
});
addEventListener('pointerup', e => {
  if (!box) return;
  const b = box; box = null; controls.enabled = tool !== 'eye';
  if (!b.el) return;
  b.el.remove();
  const x0 = Math.min(b.x, e.clientX), x1 = Math.max(b.x, e.clientX), y0 = Math.min(b.y, e.clientY), y1 = Math.max(b.y, e.clientY);
  const hit = G.models.filter(m => { if (!m.alive) return false; tmp.set(m.x, heightAt(m.x, m.z) + m.height * .5, m.z).project(camera); const sx = (tmp.x + 1) / 2 * innerWidth, sy = (1 - tmp.y) / 2 * innerHeight; return tmp.z < 1 && sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1; }).filter(groupable);
  b.dragged = 1; down = null;
  { const sm = selM(), sd = groupSide() || (sm && groupable(sm) && hit.includes(sm) ? sm.side : hit[0] && hit[0].side); for (let i = hit.length - 1; i >= 0; i--) if (hit[i].side !== sd) hit.splice(i, 1); }
  if (isGuest()) return NET.send({ t: 'box', ids: hit.map(m => m.id) });
  boxSelect(hit);
});
function boxSelect(hit) {
  if (!hit.length) return flash('No model in the box can move now.');
  const s = selM(); if (!(s && group.has(s.id) && groupable(s) && s.side === hit[0].side)) { group.clear(); if (s && groupable(s) && s.side === hit[0].side) group.add(s.id); }
  for (const m of hit) group.add(m.id);
  if (!selM() || !group.has(sel)) sel = hit[0].id;
  flash(`${groupList().length} models selected. ${matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Click'} the board to move them together.`);
  clearPrev(); refresh();
}
cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && tool !== 'eye') { lastHover = 0; touchTip = true; hover(e); } down = { x: e.clientX, y: e.clientY }; if (tool === 'eye') look.drag = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointermove', e => { if (tool === 'eye') { if (look.drag) { look.yaw -= (e.clientX - look.drag.x) * .005; look.pitch = Math.max(-1.2, Math.min(1.2, look.pitch - (e.clientY - look.drag.y) * .005)); look.drag = { x: e.clientX, y: e.clientY }; applyEye(); } return; } if (e.buttons === 0) hover(e); });
cv.addEventListener('pointerup', e => { if (tool === 'eye') { look.drag = null; return; } const tap = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12; down = null; if (tap) click(e); else if (e.pointerType !== 'mouse') clearPrev(); touchTip = false; });
cv.addEventListener('pointerleave', () => { clearPrev(); if (hov != null) { hov = null; updateRings(); } });
function applyEye() { const m = G.models[look.id], y = heightAt(m.x, m.z) + m.height * .9 + .05; camera.position.set(m.x, y, m.z); camera.lookAt(m.x + Math.sin(look.yaw) * Math.cos(look.pitch), y + Math.sin(look.pitch), m.z + Math.cos(look.yaw) * Math.cos(look.pitch)); }
function setTool(t) {
  if (tool === 'eye' && t !== 'eye') { camera.position.copy(look.save.p); controls.target.copy(look.save.t); controls.enabled = true; const g = objs[look.id]; if (g && G.models[look.id].alive) g.visible = true; camera.lookAt(controls.target); }
  if (tool === 'measure' && t !== 'measure') { meas = { a: null, b: null }; clearG(measG); }
  tool = t;
  if (t === 'eye') {
    const m = selM(); if (!m || !m.alive) { tool = null; flash('First pick a model to look through its eyes.'); renderTop(); return; }
    look.save = { p: camera.position.clone(), t: controls.target.clone() }; look.id = m.id; controls.enabled = false; objs[m.id].visible = false;
    const foe = alive(other(m.side)).sort((a, b) => cdist(a, m) - cdist(b, m))[0]; look.yaw = foe ? Math.atan2(foe.x - m.x, foe.z - m.z) : m.rot; look.pitch = -.06; applyEye();
  }
  clearPrev(); updateSelVis(); renderTop(); renderHint();
}
$('tMeasure').onclick = () => setTool(tool === 'measure' ? null : 'measure');
$('tGroup').onclick = () => { if (!G) return; setTool(null); groupMode = !groupMode; if (!groupMode) clearGroup(); else flash(`Group: ${matchMedia('(pointer: coarse)').matches ? 'tap' : 'click'} your models one by one, or drag a box around them. Then ${matchMedia('(pointer: coarse)').matches ? 'tap' : 'click'} the board to move them together.`); clearPrev(); refresh(); };
$('tEye').onclick = () => setTool(tool === 'eye' ? null : 'eye');
$('tUndo').onclick = () => {
  if (busy || blocked() || !canUndo()) return;
  if (isGuest()) return NET.send({ t: 'undo' });
  doUndo();
};
function doUndo() {
  if (busy || questionOpen() || blocked() || !canUndo()) return;
  const u = undo.pop(); if (!u) return;
  if (u.grp) {
    const all = [u]; while (undo.length && undo[undo.length - 1].grp === u.grp) all.push(undo.pop());
    for (const v of all) { const m = G.models[v.id]; m.x = v.x; m.z = v.z; if (v.drum) { const o = G.props.find(p => p.id === v.drum.id); if (o) { o.x = v.drum.x; o.z = v.drum.z; } } if (v.lug) { const o = G.models[v.lug.id]; o.x = v.lug.x; o.z = v.lug.z; o.st.lugged = 0; snap(o); } if (!v.deploy) { m.rot = v.rot; m.st = JSON.parse(v.prev); if (m.st.act === 1) delete m.st.act; { const e = G.log.shift(), i = logHist.indexOf(e); if (i >= 0) logHist.splice(i, 1); } } snap(m); }
    if (!u.deploy) { G.cur = null; renderLog(); logViewSoon(); }
    G.ver++; sel = u.id; flash(all.some(v => v.lug) ? 'Put back, with what they carried.' : `Group of ${all.length} put back.`); return afterAction();
  }
  const m = G.models[u.id]; m.x = u.x; m.z = u.z;
  if (u.drum) { const o = G.props.find(p => p.id === u.drum.id); if (o) { o.x = u.drum.x; o.z = u.drum.z; } }
  if (!u.deploy) { m.rot = u.rot; m.st = JSON.parse(u.prev); if (u.t) { const e = G.models[u.t.id]; e.rot = u.t.rot; snapRot(e); } G.cur = m.id; m.st.act = 1; { const e = G.log.shift(), i = logHist.indexOf(e); if (i >= 0) logHist.splice(i, 1); } renderLog(); logViewSoon(); }
  G.ver++; snap(m); sel = m.id; afterAction();
}
$('tView').onclick = e => { e.stopPropagation(); const m = $('viewMenu'); m.hidden = !m.hidden; $('tView').setAttribute('aria-expanded', String(!m.hidden)); };
$('viewMenu').addEventListener('change', e => { const k = e.target.dataset.view; if (!k) return; UI[k] = e.target.checked; saveUI(); applyView(); if (k === 'askRoll') tellAskRoll(); });
addEventListener('pointerdown', e => { if (!$('viewMenu').hidden && !e.target.closest('#viewMenu,#tView')) { $('viewMenu').hidden = true; $('tView').setAttribute('aria-expanded', 'false'); } }, true);
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { UI[b.dataset.close] = false; saveUI(); applyView(); });
$('logFold').onclick = () => { UI.logFold = !UI.logFold; saveUI(); applyView(); };
$('toast').onclick = () => { $('toast').hidden = true; UI.dice = true; saveUI(); applyView(); };
applyView();
/* the starting view from one side's edge: as on a wide screen, but moved back until the whole width of the table fits
   (on a phone held upright the table was cut off at both sides) */
function homeCam(side) {
  const sg = edgeSg(side || 'good'), upright = innerWidth < innerHeight * .8, tgt = new V(0, 0, 2 * sg),
    dir = new V(0, 38, (upright ? 15 : 35) * sg).normalize();   // on an upright screen more from above: the width sets the distance, so a slanting view leaves half of the screen empty
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  const corners = [[-HALF, -HALF], [HALF, -HALF], [-HALF, HALF], [HALF, HALF]].map(([x, z]) => new V(x, 0, z));
  let d = Math.hypot(38, 35);
  for (; d < 200; d += 1) {
    camera.position.copy(tgt).addScaledVector(dir, d); camera.lookAt(tgt); camera.updateMatrixWorld();
    if (corners.every(c => { const p = c.clone().project(camera); return Math.abs(p.x) <= .96 && (!arrives() || Math.abs(p.y) <= .78); })) break;   // where armies arrive from the edges, the near edge has to be in view too
  }
  controls.maxDistance = Math.max(95, d + 10); scene.fog.near = Math.max(90, d + 40); scene.fog.far = Math.max(180, d + 130);
  camera.position.copy(tgt).addScaledVector(dir, d); controls.target.copy(tgt); camera.lookAt(tgt);
  return d;
}
$('tCam').onclick = () => { setTool(null); homeCam(humanSide() || 'good'); };
$('next').onclick = async () => {
  if (!G || busy || (aiBusy && !(G.compel && G.compel.done))) return;
  if (G.phase === 'over') return toMenu();
  if (blocked()) return;
  $('next').disabled = true;
  if (isGuest()) return NET.send({ t: 'next' });
  try { await pressNext(); } finally { refresh(); }
};
async function pressNext() {
  if (!G || busy || (aiBusy && !(G.compel && G.compel.done)) || G.phase === 'over' || blocked()) return;
  if (questionOpen()) return flash(ANSWER_FIRST);
  if (G.phase === 'deploy' && G.dep) {
    const D = G.dep;
    if (D.stage === 'warbands' && D.cur && mine(D.cur.side)) return depDone(D.cur.side);
    if (D.stage === 'objectives') return flash('Click the table to place the objective.');
    if (D.stage === 'treasure') return flash('Click a piece of terrain to hide the treasure in.');
    if (D.stage === 'markers' && mine(D.who)) return depSkipMarkers();
    if (D.stage === 'mirrors') return flash('Click the table to set down the Dwarven Mirror.');
    return;
  }
  if (NET && G.phase === 'deploy') {
    const me = actor || NET.side, bad = deployProblems(me); if (bad) return flash(bad);
    G.depReady = G.depReady || {}; G.depReady[me] = 1; undo = undo.filter(u => G.models[u.id].side !== me);
    log(`${SIDE[me].naam} has finished deploying.`, me);
    if (!G.depReady[other(me)]) { refresh(); return; }
  }
  await advance();
}
function deployProblems(side, wb) {
  for (const o of liveProps().filter(o => o.kind === 'mirror')) { if (side && o.owner !== side) continue; const gal = alive(o.owner).find(m => m.gear.mirror); if (gal && Math.hypot(o.x - gal.x, o.z - gal.z) - o.r - gal.r > 6) return 'The Mirror of Galadriel must stand within 6″ of her.'; }
  for (const m of G.models) {
    if (side && m.side !== side) continue;
    if (wb != null && m.wb !== wb) continue;
    if (hiddenM(m) || m.reserve) continue;
    const cap = leaderOf(m);
    if (!inZone(zoneSide(m), m.x, m.z, m.r)) return nearFoe(zoneSide(m), m.x, m.z, m.r) ? `${nm(m)} stands within 1″ of the enemy.` : `${nm(m)} stands outside the deployment zone.`;
    if (!G.camp && cap !== m && Math.hypot(m.x - cap.x, m.z - cap.z) - cap.r - m.r > 6) return `${nm(m)} stands more than 6″ from ${nm(cap)}.`;
  }
  return '';
}
$('hMenu').onclick = () => toMenu();
$('turn').addEventListener('click', e => { if (e.target.closest('#objBar') && G && !busy && $('modal').hidden) showScore(); });
function toMenu() { setTool(null); dropPeek(); $('hud').hidden = true; $('modal').hidden = true; window.showScreen('scrMenu'); }
$('markers').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; if (isGuest()) return NET.send({ t: 'fight', k: +b.dataset.f }); openCombat(G.fights[+b.dataset.f]); });
function escape() { if (blocked()) return; if (G.compel && G.compel.done) { const d = G.compel.done; G.compel = null; d(); } if (G.pick || G.compel || G.lightning) { G.pick = null; G.compel = null; G.lightning = null; refresh(); } if (group.size || groupMode) { clearGroup(); groupMode = false; refresh(); } }
addEventListener('keydown', e => {
  if (!G || $('hud').hidden) return;
  if (e.key === 'Escape') { if (isGuest()) NET.send({ t: 'esc' }); else escape(); setTool(null); }
  else if (!$('modal').hidden) return;
  else if (e.key === 'm') setTool(tool === 'measure' ? null : 'measure'); else if (e.key === 'e') setTool(tool === 'eye' ? null : 'eye'); else if (e.key === 'g') $('tGroup').click();
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

/* ================= Render loop ================= */
const tmp = new V(); let lastRender = 0;
/* The depth buffer has a fixed number of steps, and nearly all of them lie close to the near plane. With a near plane of .05 the
   steps far away are larger than the gap between the cloth and the wooden board below it, so zoomed out the dark wood came through
   the grass in stripes. So the near plane moves out with the camera: to half the distance to the nearest thing there is to draw.
   Half is safe: a point at distance d in the corner of the picture lies deeper than d / 2 for every normal screen shape. */
const NEAR_MIN = .05, SCENE_TOP = 22;   // nothing on the table is drawn higher than this
function fitNear() {
  const p = camera.position, off = (v, r) => Math.max(0, Math.abs(v) - r);
  const board = Math.hypot(off(p.x, HALF + 2), Math.max(0, p.y - SCENE_TOP), off(p.z, HALF + 2));
  const wood = Math.hypot(off(p.x, 70), Math.max(0, p.y), off(p.z, 55));   // the big table top around it
  const near = Math.max(NEAR_MIN, Math.min(board, wood) * .5);
  if (Math.abs(near - camera.near) > camera.near * .02) { camera.near = near; camera.updateProjectionMatrix(); }
}
function frame() {
  requestAnimationFrame(frame); const now = performance.now();
  for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i], k = Math.min(1, (now - tw.t0) / tw.dur); tw.fn(k); if (k >= 1) { tweens.splice(i, 1); tw.done && tw.done(); } }
  if (FAST && now - lastRender < 400) return; lastRender = now;
  if (window.FigModel) FigModel.lod(camera);
  if (tool !== 'eye') controls.update();
  fitNear();
  const placed = [];
  if (G) document.querySelectorAll('.mk').forEach(b => {
    const f = G.fights[+b.dataset.f]; if (!f) return; const ms = f.good.concat(f.evil).map(i => G.models[i]).filter(m => m.alive); if (!ms.length) { b.hidden = true; return; }
    tmp.set(ms.reduce((a, m) => a + m.x, 0) / ms.length, 0, ms.reduce((a, m) => a + m.z, 0) / ms.length); tmp.y = heightAt(tmp.x, tmp.z) + 2.6; tmp.project(camera);
    b.hidden = tmp.z > 1; let px = (tmp.x + 1) / 2 * innerWidth, py = (1 - tmp.y) / 2 * innerHeight;
    for (let k = 0; k < 8 && placed.some(([qx, qy]) => Math.abs(qx - px) < 120 && Math.abs(qy - py) < 44); k++) py -= 46;
    placed.push([px, py]); b.style.left = px + 'px'; b.style.top = py + 'px';
  });
  if (G) for (const m of G.models) if (m.on != null && m.alive) {
    const g = objs[m.id], bg = objs[m.on]; if (!g || !bg) continue;
    const [lx, lz, ly] = (window.FigModel && FigModel.seat(m, G.models[m.on])) || seatOf(m), r = bg.rotation.y, c = Math.cos(r), sn = Math.sin(r);
    g.position.set(bg.position.x + lz * sn + lx * c, bg.position.y + ly, bg.position.z + lz * c - lx * sn); g.rotation.y = r;
  }
  placeBadges();
  updateFlames(now);
  SCENERY.tick(now); SCENERY.trample(G ? G.models.filter(m => m.alive && !hiddenM(m)) : []);
  seeThroughTrees();
  freshShadows(now);
  renderer.render(scene, camera);
}
/* Drawing the shadows means drawing every figure and stone a second time. Most of the time nothing on the table moves, so the
   shadows of the last picture are kept: they are made again while something moves, after every change of the battle, and in
   any case twice a second (a figure whose file has just arrived, a new battlefield). */
let shadowSig = '', shadowAt = 0;
function freshShadows(now) {
  renderer.shadowMap.autoUpdate = false;
  const sig = tweens.length || flameG.children.length ? '' : (G ? G.ver : -1) + '|' + scene.children.length + '|' + tool;
  if (sig && sig === shadowSig && now - shadowAt < 500) return;
  renderer.shadowMap.needsUpdate = true; shadowSig = sig; shadowAt = now;
}
frame();

