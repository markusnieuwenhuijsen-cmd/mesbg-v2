/* War Table – rules engine, between parts 4b and 5: Capture & Control, Lords of Battle, Command the Battlefield, Seize the Prizes, Storm the Camp,
   Stake a Claim, Treasure Hoard and Clash by Moonlight (Matched Play Guide p.22, 25, 30, 32, 34, 24, 33 and 37). The parts share their names. */
/* ================= Deployment zones =================
   The usual zone runs along an army's own edge (zoneDepth). Storm the Camp: a camp within 18" of a corner of the table, G.camp[side] = [sign of x, sign of z].
   Treasure Hoard: within 12" of the middle of the army's own edge (inMiddle).
   Capture & Control: G.dep.lim says that the Warband now being placed must stand within 12" of the centre line. */
const NEARLINE = 12;
const inCamp = (side, x, z, r) => { const [cx, cz] = G.camp[side]; return Math.hypot(x - cx * HALF, z - cz * HALF) + r <= zoneDepth() + 1e-6; };
const inMiddle = (side, x, z, r) => Math.hypot(x, z - edgeSg(side) * HALF) + r <= zoneDepth() + 1e-6;
/* the deployments with a zone of 24": at least 1" from the enemy */
const nearFoe = (side, x, z, r) => !!(scenOf().apart && G.phase === 'deploy' && G.dep) && G.models.some(o => o.side !== side && o.alive && !o.traitor && o.on == null && !hiddenM(o) && Math.hypot(o.x - x, o.z - z) - o.r - r < 1 - 1e-6);
const tooFarBack = (side, z, r) => !!(G.phase === 'deploy' && G.dep && G.dep.lim && G.dep.lim.side === side && G.dep.lim.near) && edgeSg(side) * z + r > NEARLINE + 1e-6;
const zoneWords = () => G.camp ? `within ${zoneDepth()}″ of your corner` : scenOf().middle ? `within ${zoneDepth()}″ of the middle of your table edge` : G.dep && G.dep.lim && G.dep.lim.near ? `in your own half, within ${NEARLINE}″ of the centre line` : zoneDepth() >= HALF ? 'in your own half of the table' : `within ${zoneDepth()}″ of your edge`;
const zoneWhy = (side, x, z, r) => nearFoe(side, x, z, r) ? 'Models are deployed at least 1″ from the enemy.' : `Outside your deployment zone (${zoneWords()}).`;
/* where an army looks when it is set up */
const faceOf = side => G.camp ? Math.atan2(-G.camp[side][0], -G.camp[side][1]) : edgeSg(side) > 0 ? Math.PI : 0;
/* who places the next Warband: the players take turns, but in Storm the Camp the first sets up his whole army before the other starts */
const depNext = side => { const a = G.camp ? side : other(side); return depLeft(a).length ? a : other(a); };
/* Capture & Control: a D6 for each Warband, 1-3 near the centre line, 4-6 anywhere in the zone. A Siege Engine has to stand at its own table edge, so its Warband does not roll */
async function nearRoll(side, wb) {
  const D = G.dep, g0 = G; D.lim = null; if (!scenOf().nearRoll || G.models.some(m => m.side === side && m.wb === wb && m.engine && !isCharge(m))) return;
  const name = nm(capOf(side, wb)); D.asking = 1; refresh();
  await rollGate(null, side, 'Where may the Warband deploy?', { text: `Warband of ${name}: on a 4 or more anywhere in its own half, otherwise within ${NEARLINE}″ of the centre line`, need: 4 });
  if (G !== g0) return; D.asking = 0;
  const r = d6(), near = r <= 3; D.lim = { side, wb, near };
  tray('Capture & Control · deployment', [{ label: `Warband of ${name}`, side, dice: [r], ok: !near, res: near ? 'near the centre line' : 'anywhere in its half' }]);
  log(`The Warband of ${name} rolls a ${r}: it deploys ${near ? `within ${NEARLINE}″ of the centre line` : 'anywhere in its own half'}.`, side);
}
/* ================= Storm the Camp ================= */
const CORNER = ([x, z]) => `${z > 0 ? 'south' : 'north'}-${x > 0 ? 'east' : 'west'}`;
/* the winner's camp goes to this corner, the enemy's to the opposite one; everything set up so far goes along */
function setCamp(side, c) {
  const [x, z] = G.camp[side], fx = c[0] / x, fz = c[1] / z;
  G.camp = { [side]: c.slice(), [other(side)]: [-c[0], -c[1]] }; G.edge = { [side]: c[1], [other(side)]: -c[1] };
  for (const m of G.models) { m.x *= fx; m.z *= fz; m.rot = faceOf(m.side); }
  for (const o of G.props || []) { o.x *= fx; o.z *= fz; }
  G.ver++;
}
async function pickCamp(w) {
  const own = G.camp[w], all = [own, [-own[0], own[1]], [own[0], -own[1]], [-own[0], -own[1]]];
  let c = own;
  if (isAI(w)) c = window.AI && AI.chooseCamp ? AI.chooseCamp(w, all) : own;
  else {
    const g0 = G; G.dep.asking = 1; refresh();
    const r = await ask(`<h3>Your camp</h3><p><b class="${w}">${SIDE[w].naam}</b> wins the roll-off (${G.dep.zoneRoll[0]} against ${G.dep.zoneRoll[1]}), picks a corner of the table as its camp and sets up its whole army within ${zoneDepth()}″ of it. The enemy then does the same in the opposite corner.</p>
      <div class="btnrow col">${all.map((k, i) => `<button ${i ? '' : 'class="seal"'} data-v="${i}">The ${CORNER(k)} corner${i ? '' : ' (marked now)'}</button>`).join('')}</div>`, w);
    if (G !== g0) return false; G.dep.asking = 0; c = all[+r.v] || own;
  }
  setCamp(w, c); log(`${SIDE[w].naam} makes camp in the ${CORNER(c)} corner, ${SIDE[other(w)].naam} in the opposite one.`, w);
  return true;
}
/* the free spot of the camp nearest to `at`, or null */
function campSpot(m, side, at) {
  let best = null; const [cx, cz] = G.camp[side], R = zoneDepth();
  for (let a = m.r + .02; a <= R; a += .4) for (let b = m.r + .02; b <= R; b += .4) {
    const x = cx * (HALF - a), z = cz * (HALF - b), d = Math.hypot(x - at.x, z - at.z);
    if ((!best || d < best.d) && inZone(side, x, z, m.r) && !blockedAt(x, z, m, 1)) best = { x, z, d };
  }
  return best;
}
/* who does not fit in the camp walks on at its corner at the end of his army's first Move Phase; until then he counts as on the table */
function campFull(m) { m.alive = 0; m.reserve = 1; m.wait = 1; visLeave(m); log(`There is no room in the camp for ${nm(m)}: he arrives at the end of the first Move Phase.`, m.side); }
function campLate(side) {
  if (!G.camp || G.turn < 1) return;
  const [cx, cz] = G.camp[side], at = { x: cx * HALF, z: cz * HALF };
  for (const m of G.models.filter(m => m.side === side && m.wait && m.on == null)) {
    m.alive = 1; const p = campSpot(m, side, at); if (!p) { m.alive = 0; continue; }
    Object.assign(m, { reserve: 0, wait: 0, arrived: G.turn, x: p.x, z: p.z, rot: faceOf(side), st: { act: 2, moved: .001 } });
    for (const o of G.models.filter(o => o.on === m.id && o.wait)) { Object.assign(o, { alive: 1, reserve: 0, wait: 0, arrived: G.turn, st: { act: 2, moved: .001 } }); refigure(o); }
    if (flag(m, 'warBeast')) syncAboard(m); if (!m.engine) snap(m); refigure(m); G.ver++; log(`${nm(m)} walks into the camp from its corner.`, side);
  }
}
/* The Campsite: whoever is in his own camp at the start of a turn passes every Courage Test of that turn */
function guardCamps() { if (G.camp) for (const m of alive()) if (Math.hypot(m.x - G.camp[armySide(m)][0] * HALF, m.z - G.camp[armySide(m)][1] * HALF) - m.r <= zoneDepth() + 1e-6) m.st.campGuard = 1; }
/* models of `who` wholly within the camp of `side` */
const inCampOf = (side, who) => alive(who).filter(m => dominance(m) > 0 && inCamp(side, m.x, m.z, m.r));
const headCount = ms => ms.reduce((n, m) => n + dominance(m), 0);
/* ================= Command the Battlefield =================
   The four quarters, [sign of x, sign of z]. A model counts when its whole base is in the quarter, but not when it is wholly within 12" of the centre. */
const QUARTERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]], WORTHLESS = 12;
const quarterAt = (x, z, r) => Math.abs(x) < r - 1e-6 || Math.abs(z) < r - 1e-6 || Math.hypot(x, z) + r <= WORTHLESS + 1e-6 ? -1 : (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0);
const quarterMen = side => { const n = [0, 0, 0, 0]; for (const m of alive(side)) { const q = quarterAt(m.x, m.z, m.r); if (q >= 0) n[q] += dominance(m); } return n; };
/* ================= Capture & Control =================
   End Phase: an objective that only one side touches is that side's from now on; one that both touch belongs to nobody. */
function takeObjectives() {
  if (G.scen !== 'capture_control') return;
  G.obj.forEach((o, i) => {
    const on = ['good', 'evil'].filter(s => objCount(o, s, objRange()) > 0), own = on.length === 2 ? null : on[0] || o.own || null;
    if (own === (o.own || null)) return;
    o.own = own; G.ver++; log(own ? `${SIDE[own].naam} takes control of objective ${i + 1}.` : `Objective ${i + 1} is contested: it belongs to nobody.`, own || '');
  });
}
const ownedObjs = s => G.obj.filter(o => o.own === s).length;
/* ================= Stake a Claim: Fortification Points =================
   At the start of every End Phase each objective gives 1 to the side with more models within 3" of it, or 2 when the enemy has none there. */
const fortOf = s => G.sides[s].fort || 0;
const leadsObjs = s => G.obj.filter(o => objCount(o, s, objRange()) > objCount(o, other(s), objRange())).length;
function fortify() {
  if (G.scen !== 'stake_claim') return;
  for (const s of ['good', 'evil']) {
    const n = G.obj.reduce((t, o) => { const f = objCount(o, s, objRange()), e = objCount(o, other(s), objRange()); return t + (f <= e ? 0 : e ? 1 : 2); }, 0);
    G.sides[s].fort = fortOf(s) + n; if (n) log(`${SIDE[s].naam} scores ${n} Fortification Point${n === 1 ? '' : 's'} (${fortOf(s)} in all).`, s);
  }
  G.ver++;
}
/* ================= Treasure Hoard, Clash by Moonlight ================= */
const artsHeld = s => G.obj.filter(o => o.art && !o.gone && o.carrier != null && armySide(G.models[o.carrier]) === s).length;
/* models wholly within 12" of the enemy's table edge */
const atEnemyEdge = s => headCount(alive(s).filter(m => -edgeSg(s) * m.z - m.r >= HALF - 12 - 1e-6));
const clashPoints = (f, n) => f <= n ? 0 : f >= 2 * n ? 4 : 1;
/* ================= Lords of Battle: the Wound Tally =================
   sides[s].hurt: the Wounds s has suffered and the Fate points it has spent, kept by wound() and kill(). It is the tally of its enemy. */
function hurt(m, n = 1) { const s = m && G.sides[armySide(m)]; if (s && n) s.hurt = (s.hurt || 0) + n; }
const tallyOf = s => G.sides[other(s)].hurt || 0;
/* a model that is removed any other way than by losing its last Wound (it flees, an engine is disabled): what it had left counts, and so do the Fate points a Hero never spent */
function hurtRest(m) { if (isCharge(m)) return; hurt(m, Math.max(0, m.w)); if (isHero(m)) hurt(m, Math.max(0, m.F || 0)); }
/* ================= Seize the Prizes and Treasure Hoard: Artefacts =================
   They lie buried under the objective markers (G.obj, art). An Infantry model that ends its Move touching one may take an Intelligence Test, without Might; one try for
   each side, Artefact and turn. After that it is a Light Object (Rules Manual p.134): found, and carried by o.carrier or lying on the ground. */
const artsOf = m => (G && G.obj || []).filter(o => o.art && !o.gone && o.carrier === m.id);
const artPos = o => { const c = o.carrier != null ? G.models[o.carrier] : null; return c ? c : o; };
const artMoved = o => { const p = artPos(o); return o.mt === G.turn || Math.hypot(p.x - o.x0, p.z - o.z0) > .05; };
const ART = o => `Artefact ${o.id + 1}`;
/* from here on the Artefact is with m, or on the ground at (x, z). A Light Object moves only once in a turn, so whether it has moved goes with it */
function artTo(o, m, x, z) {
  if (artMoved(o)) o.mt = G.turn;
  o.carrier = m ? m.id : null; o.x = m ? m.x : x; o.z = m ? m.z : z; o.x0 = o.x; o.z0 = o.z; G.escTurn = G.turn; G.ver++;
}
function artTurn() { for (const o of G.obj || []) if (o.art) { const p = artPos(o); o.x = o.x0 = p.x; o.z = o.z0 = p.z; } }
const canHold = m => m.alive && !m.engine && m.on == null && !flag(m, 'warBeast') && !flag(m, 'chariot');
/* the Artefacts m may try to free now */
function buried(m) {
  if (!G || !scenOf().arts || G.phase !== 'move' || !m || !m.alive || m.side !== G.active || !kwHas(m, 'Infantry') || isCav(m) || !canHold(m) || m.traitor || m.lent || m.fx.transfix) return [];
  if ((engaged(m) && !m.st.charged) || (m.st.act === 2 && !m.st.moved) || (m.st.act !== 2 && G.cur !== m.id && canActivate(m, true))) return [];
  return G.obj.filter(o => o.art && !o.found && !o.gone && onObj(m, o) && (o.tried || {})[m.side] !== G.turn);
}
async function uncover(m, id) {
  const o = buried(m).find(o => o.id === id), g0 = G; if (!o) return false;
  if (m.st.act !== 2 && G.cur !== m.id && !await beginActivation(m)) return false;
  if (!buried(m).includes(o)) return false;
  o.tried = Object.assign({}, o.tried, { [m.side]: G.turn }); undo.length = 0; const groups = [];
  await intGate(m, groups); if (G !== g0) return true;
  const ok = intTest(m, groups); tray('Uncovering an Artefact', groups);
  if (ok) { o.found = 1; o.x0 = o.x; o.z0 = o.z; artTo(o, m); }
  log(ok ? `${nm(m)} frees ${ART(o)} and takes it.` : `${nm(m)} cannot free ${ART(o)}.`, m.side);
  finishActivation(m); G.ver++; refresh(); return true;   // it is done at the end of the Move
}
/* a model that touches a loose Artefact on its way picks it up; Cavalry would have to Dismount first. One that has moved this turn stays where it is, so only who ends his Move there can take it up */
function artPickup(m, pts) {
  if (!G || !scenOf().arts || !canHold(m) || isCav(m) || m.traitor) return false;
  let got = false;
  for (const o of G.obj) {
    if (!o.art || !o.found || o.gone || o.carrier != null) continue;
    const near = (x, z) => Math.hypot(x - o.x, z - o.z) - o.r - m.r <= .12, moved = artMoved(o); let hit = near(m.x, m.z);
    if (!moved) for (let i = 1; !hit && pts && i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .2)); for (let k = 0; k <= n && !hit; k++) hit = near(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n); }
    if (!hit) continue;
    const from = { x: o.x, z: o.z }; artTo(o, m); if (Math.hypot(m.x - from.x, m.z - from.z) - o.r - m.r > .12) o.mt = G.turn;   // he carried it on
    got = true; log(`${nm(m)} picks up ${ART(o)}.`, m.side);
  }
  return got;
}
/* passing on: to a friend in base contact, once a turn, neither of them Engaged. When it has moved this turn, whoever gets it stays where he is */
function artMates(m) {
  if (!G || G.phase !== 'move' || m.side !== G.active || !m.alive || m.lent || engaged(m) || m.fx.transfix || !artsOf(m).some(o => o.passT !== G.turn)) return [];
  if (m.st.act !== 2 && G.cur !== m.id && canActivate(m, true)) return [];
  return alive(m.side).filter(o => o !== m && canHold(o) && !o.traitor && !engaged(o) && touching(m, o));
}
async function passArt(m, id) {
  const t = artMates(m).find(o => o.id === id); if (!t) return false;
  if (m.st.act !== 2 && G.cur !== m.id && !await beginActivation(m)) return false;
  let still = 0;
  for (const o of artsOf(m).filter(o => o.passT !== G.turn)) { still = still || artMoved(o); artTo(o, t); o.passT = G.turn; log(`${nm(m)} passes ${ART(o)} to ${nm(t)}.`, m.side); }
  undo.length = 0; if (m.st.act === 1) finishActivation(m); if (still && t.st.act !== 2) { t.st.act = 2; if (G.cur === t.id) G.cur = null; }
  G.ver++; refresh(); return true;
}
/* a carrier leaves the table as a casualty: whoever slew him in Combat, touching him, has the Artefact at once; otherwise it lies where he stood */
function artDeath(t, src) {
  for (const o of artsOf(t)) {
    if (src && src.alive && src.side !== t.side && G.phase === 'fight' && canHold(src) && touching(src, t)) { artTo(o, src); log(`${nm(src)} takes ${ART(o)} from the fallen ${nm(t)}.`, src.side); }
    else { artTo(o, null, t.x, t.z); log(`${nm(t)} drops ${ART(o)}.`, t.side); }
  }
}
/* a Move after a Heroic Combat or a Barge: an Artefact that has moved this turn cannot move again, so it stays behind */
async function leaveMoved(m) {
  const os = artsOf(m).filter(artMoved); if (!os.length) return true;
  if (!isAI(m.side) && (await ask(`<h3>Leave the Artefact behind?</h3><p>An Artefact moves only once in a turn, and this one has. If ${esc(nm(m))} moves on, it stays here on the ground.</p><div class="btnrow"><button class="seal" data-v="n">Stay with it</button><button data-v="y">Move on without it</button></div>`, m.side)).v !== 'y') return false;
  for (const o of os) { artTo(o, null, m.x, m.z); log(`${nm(m)} leaves ${ART(o)} behind.`, m.side); }
  return true;
}
const bothLow = () => ['good', 'evil'].every(s => standing(s) <= G.sides[s].start * .25);
/* what the Artefacts are worth to s now: [text, points] */
function artPoints(s) {
  return G.obj.filter(o => o.art).map(o => {
    if (o.gone) return [`${ART(o)} carried off the table`, o.off === s ? 4 : 0];
    const c = o.carrier != null ? G.models[o.carrier] : null;
    if (c) return [`${ART(o)} carried in ${edgeSg(s) * c.z >= 0 ? 'our own' : 'the enemy'} half`, armySide(c) !== s ? 0 : edgeSg(s) * c.z >= 0 ? 2 : 3];
    return [`more models near ${ART(o)}`, objCount(o, s, 3) > objCount(o, other(s), 3) ? 1 : 0];
  });
}
/* ================= what is drawn on the table: the camps, the quarters ================= */
function scenMarks() {
  if (!G || G.phase === 'over') return;
  if (G.camp) for (const s of ['good', 'evil']) {
    const [cx, cz] = G.camp[s], R = zoneDepth(), pts = []; for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI / 2; pts.push([cx * (HALF - Math.sin(a) * R), cz * (HALF - Math.cos(a) * R)]); }
    selG.add(line3(groundLine(pts), SIDE[s].hex, .85));
  } else if (scenOf().middle && G.phase === 'deploy') for (const s of ['good', 'evil']) {
    const R = zoneDepth(), pts = []; for (let k = 0; k <= 32; k++) { const a = (k / 32 - .5) * Math.PI; pts.push([Math.sin(a) * R, edgeSg(s) * (HALF - Math.cos(a) * R)]); }
    selG.add(line3(groundLine(pts), SIDE[s].hex, .85));
  } else if (G.phase === 'deploy') for (const s of ['good', 'evil']) { const z = edgeSg(s) * (HALF - zoneDepth() + (zoneDepth() >= HALF ? .12 : 0)); selG.add(line3([[-24, z], [24, z]].map(([x, zz]) => new V(x, heightAt(x, zz) + .08, zz)), SIDE[s].hex, .8)); }
  const L = G.phase === 'deploy' && G.dep && G.dep.lim; if (L && L.near) selG.add(line3(groundLine([[-HALF, edgeSg(L.side) * NEARLINE], [HALF, edgeSg(L.side) * NEARLINE]]), 0xffc760, .9));
  if (G.scen === 'treasure_hoard' && G.phase !== 'deploy') for (const s of ['good', 'evil']) selG.add(line3(groundLine([[-HALF, edgeSg(s) * (HALF - 12)], [HALF, edgeSg(s) * (HALF - 12)]]), SIDE[s].hex, .4));   // the strip that gives the enemy 1 or 2 points
  if (G.scen === 'command_battlefield') {
    selG.add(loop3(0, 0, WORTHLESS, 0xf3e3b5, .5));
    for (const [a, b] of [[[-HALF, 0], [0, 0]], [[0, 0], [HALF, 0]], [[0, -HALF], [0, 0]], [[0, 0], [0, HALF]]]) selG.add(line3(groundLine([a, b]), 0xf3e3b5, .45));
  }
}
/* ================= Victory Points ================= */
Object.assign(NEWVP, {
  capture_control(s, e, add) { const n = ownedObjs(s); add(3 * n, `${n} objective${n === 1 ? '' : 's'} under our control`); },
  lords_of_battle(s, e, add) {
    const f = tallyOf(s), n = tallyOf(e); add(!alive(e).length || (f && f >= 3 * n) ? 12 : f && f >= 2 * n ? 8 : f > n ? 4 : 0, `Wound Tally: ${f} against ${n}`);
    const h = G.models.filter(m => m.side === e && isHero(m) && !m.alive && !m.reserve).length; add(Math.min(2, h), 'enemy Heroes slain');
  },
  command_battlefield(s, e, add) {
    const f = quarterMen(s), n = quarterMen(e); QUARTERS.forEach((q, i) => add(objPoints(f[i], n[i]), `the ${CORNER(q)} quarter: ${f[i]} against ${n[i]}`));
    if (standing(e) <= G.sides[e].start * .25) add(2, 'enemy reduced to 25%');
  },
  seize_prizes(s, e, add) { for (const [t, n] of artPoints(s)) add(n, t); },
  storm_camp(s, e, add) {
    const us = inCampOf(e, s), f = headCount(us), n = headCount(inCampOf(e, e));
    if (f > n) add(us.some(m => m.gear.banner) ? 10 : us.some(isHero) ? 7 : 5, `enemy camp captured (${f} against ${n})${us.some(m => m.gear.banner) ? ', with a banner' : us.some(isHero) ? ', with a Hero' : ''}`);
    add(Math.min(5, f), `${f} model${f === 1 ? '' : 's'} in the enemy camp`);
  },
  stake_claim(s, e, add) {
    const f = fortOf(s), n = fortOf(e); add(f <= n ? 0 : f >= 3 * n ? 12 : f >= 2 * n ? 8 : 4, `Fortification Points: ${f} against ${n}`);
    const a = leadsObjs(s), b = leadsObjs(e); if (a > b) add(2, `most objectives held: ${a} against ${b}`);
  },
  treasure_hoard(s, e, add) {
    const n = artsHeld(s), k = atEnemyEdge(s); add(2 * n, `${n} Artefact${n === 1 ? '' : 's'} held`);
    add(k >= 3 ? 2 : k ? 1 : 0, `${k} model${k === 1 ? '' : 's'} within 12″ of the enemy edge`);
  },
  clash_moonlight(s, e, add) {
    const f = objCount(G.obj[0], s, objRange()), n = objCount(G.obj[0], e, objRange()); add(clashPoints(f, n), `models near the centre: ${f} against ${n}`);
    add(Math.min(4, G.models.filter(m => m.side === e && isHero(m) && !m.alive && !m.reserve).length), 'enemy Heroes slain');
  }
});
/* the numbers in the bar at the top */
const SCENBAR = {
  capture_control: ['Objectives', ownedObjs], lords_of_battle: ['Wound Tally', tallyOf],
  command_battlefield: ['Quarters', s => { const f = quarterMen(s), n = quarterMen(other(s)); return f.reduce((t, k, i) => t + objPoints(k, n[i]), 0); }],
  seize_prizes: ['Artefacts', s => artPoints(s).reduce((t, a) => t + a[1], 0)], storm_camp: ['In the enemy camp', s => headCount(inCampOf(other(s), s))],
  stake_claim: ['Fortification', fortOf], treasure_hoard: ['Artefacts', artsHeld], clash_moonlight: ['Centre', s => objCount(G.obj[0], s, objRange())]
};
