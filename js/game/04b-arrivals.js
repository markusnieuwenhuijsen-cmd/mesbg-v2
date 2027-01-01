/* War Table – rules engine, between parts 4 and 5: armies that arrive during the battle (Hold Ground, Reconnoitre), escaping off the table,
   and the scoring and the end of the scenarios Hold Ground, Reconnoitre and Lead from the Front. The parts share their names. */
/* ================= Warg Scouts (Wolves of Isengard) =================
   After deployment and before the first roll for Priority, up to D6 Warriors make a free Move and then shoot. G.scouts = { side, left: how many, used: their ids,
   todo: the other side that still scouts, bring: in scenarios where Warbands arrive, the Warriors that still have to come on, each as a Warband of its own that rolled a 6 }.
   The Move and Shoot Phase of the game are used for it, in turn 0; nobody can Charge. True while it goes on: the last step starts turn 1. */
const scoutOK = m => !G.scouts || m.side === G.scouts.side && !isHero(m) && !m.engine && (G.scouts.used.includes(m.id) || G.scouts.used.length < G.scouts.left);
const scoutUse = m => { if (G.scouts && !G.scouts.used.includes(m.id)) G.scouts.used.push(m.id); };
async function wargScouts(todo = ['evil', 'good'].filter(s => G.sides[s] && G.sides[s].key === 'WI')) {
  const side = todo[0]; if (!side) { G.scouts = null; return false; }
  const men = G.models.filter(m => m.side === side && !isHero(m) && !m.engine && (m.alive || m.wait) && !m.traitor); if (!men.length) return wargScouts(todo.slice(1));
  await rollGate(null, side, 'Warg Scouts', { text: 'Up to D6 Warriors make a free Move before the battle' });
  const n = Math.min(d6(), men.length); tray('Warg Scouts', [{ label: 'Warg Scouts: Warriors that may Move', side, dice: [n], ok: true, res: `${n}` }]);
  log(`Warg Scouts: up to ${n} Warrior${n > 1 ? 's' : ''} may Move and shoot before the first turn.`, side);
  G.scouts = { side, left: n, used: [], todo: todo.slice(1) };
  if (arrives()) {
    let ids = men.map(m => m.id).slice(-n);
    if (!isAI(side)) {
      const kinds = []; for (const m of men) { const t = kitText(m), k = kinds.find(q => q.t === t); if (k) k.ids.push(m.id); else kinds.push({ t, ids: [m.id] }); }
      const r = await ask(`<h3>Warg Scouts</h3><p>Up to <b>${n}</b> Warriors come on before the first turn. How many of each?</p>${kinds.map((k, i) => `<label>${esc(k.t)} <select name="ws${i}">${Array.from({ length: Math.min(n, k.ids.length) + 1 }, (_, j) => `<option value="${j}">${j}</option>`).join('')}</select></label>`).join('')}<div class="btnrow"><button class="seal" data-v="go">Go on</button></div>`, side);
      ids = kinds.flatMap((k, i) => k.ids.slice(0, +((r.vals || {})['ws' + i] || 0))).slice(0, n);
    }
    G.scouts.bring = ids; return nextScout();
  }
  G.phase = 'move'; G.active = side; G.mv = { sub: 'normal', queue: [], hero: null }; G.cur = null; G.ver++; refresh(); return true;
}
const kitText = m => `${nm(m)}${m.gear.shield ? ', shield' : ''}${m.gear.missile ? ', ' + MISSILES[m.gear.missile].naam.toLowerCase() : ''}`;
/* the next scout of an arriving army comes on: its own player picks the edge (Maelstrom of Battle), or its own edge (Reconnoitre) */
async function nextScout() {
  const Q = G.scouts, side = Q.side, edges = scenOf().arrive === 'maelstrom' ? 'nsew' : ownEdge(side);
  while (Q.bring.length) {
    const m = G.models[Q.bring.shift()], wb = 100 + m.id; m.wb0 = m.wb; m.wb = wb;
    const pts = arrivePoints(side, wb, edges);
    if (!pts.length) { m.wb = m.wb0; delete m.wb0; continue; }
    if (isAI(side)) { const at = AI.arriveAt(side, side, wb, pts); comeOn(side, wb, at, at.plan); scoutIn(m); continue; }
    G.phase = 'move'; G.active = side; G.placeW = { arrive: 1, id: m.id, side, wb, who: side, edges }; G.ver++; refresh(); return true;
  }
  return scoutsDone();
}
function scoutIn(m) { m.wb = m.wb0; delete m.wb0; scoutUse(m); m.arrived = 0; }
/* the free Moves are done: whoever moved may shoot, and those that are still to be chosen */
async function scoutsShoot() {
  for (const m of G.models) if (m.st.walked && !m.st.moved) m.st.moved = m.st.walked;
  G.phase = 'shoot'; G.cur = null; G.sh = { sub: 'normal', queue: [], hero: null }; G.ver++;
  if (!alive(G.scouts.side).some(m => !canShoot(m) && foesOf(m.side).some(e => !shotInfo(m, e).err))) return scoutsDone();
  refresh();
}
async function scoutsDone() {
  const todo = G.scouts.todo; for (const m of G.models) m.st = {};
  if (await wargScouts(todo)) return true;
  G.phase = 'priority'; await newTurn(); return true;
}
/* ================= Reinforcements by Warband =================
   Rules Manual p.37 and Matched Play Guide p.12 (Maelstrom of Battle) and p.20 (Reconnoitre). A Warband that is still to arrive has `wait` and `reserve`:
   it counts as being on the battlefield for Broken and for the 25%. At the end of a side's Activation Phase it rolls for each of them, one at a time:
   - Maelstrom of Battle: 1 not yet; 2 the opponent picks a point on the north or south edge, 3 on the east or west edge; 4 and 5 the same, but the own
     player picks; 6 the own player picks any edge.
   - Reconnoitre: 4+ from the own edge, with +1 for each turn before this one.
   The Captain may add Might. The point lies at least 6" from a corner, the Captain enters there and his Followers within 3" of it. Nobody may Charge.
   The engine sets the Warband down just inside the edge; what that took of its Move is st.walked, so the models can Move on with the rest. */
/* Ambush (Wolves of Isengard): its models may Charge on the turn they arrive, without a Courage Test for Terror */
const inAmbush = m => m.arrived === G.turn && armyOf(m) === 'WI';
const justCame = m => m.arrived === G.turn && !inAmbush(m);
const arrives = () => !!(G && scenOf().arrive);
const waitingWbs = side => [...new Set(G.models.filter(m => m.side === side && m.wait && !m.traitor).map(m => m.wb))].sort((a, b) => a - b);
const waitMen = (side, wb) => G.models.filter(m => m.side === side && m.wb === wb && m.wait && !m.traitor);
/* the Warbands this side still has to roll for this turn */
function arrivalsLeft(side) {
  if (!arrives() || !G.sides[side]) return [];
  const a = G.sides[side].arr, done = a && a.turn === G.turn ? a.done : [];
  return waitingWbs(side).filter(wb => !done.includes(wb));
}
/* nobody starts on the table: every Warband waits, with its engines, its riders and its props */
async function armiesWait() {
  const g0 = G, D = G.dep;
  for (const side of ['good', 'evil']) for (const wb of wbsOf(side)) if (canAmbush(side, wb)) {
    D.asking = 1; refresh(); const keep = await keepAmbush(side, wb); if (G !== g0) return; D.asking = 0;
    if (keep) { for (const m of G.models.filter(m => m.side === side && m.wb === wb)) { m.alive = 0; m.reserve = 1; visLeave(m); } log(`${SIDE[side].naam} keeps the Warband of ${nm(capOf(side, wb))} in reserve (Mercenary Ambush).`, side); }
  }
  G.zone = 0;
  for (const m of G.models) { m.undeployed = 0; if (m.alive) { m.alive = 0; m.reserve = 1; m.wait = 1; visLeave(m); } }
  for (const o of G.props || []) {
    const men = G.models.filter(m => m.side === o.owner && m.wait && (o.kind === 'mirror' ? m.gear.mirror : o.kind === 'drum' && m.drumOf === o.id));
    if (men.length) { o.wait = 1; o.x = 1000; o.z = 1000; }
  }
  G.ver++; await depFinish();
}
/* ---------- where a Warband can come on ---------- */
const EDGE = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }, EDGENAME = { n: 'north', s: 'south', e: 'east', w: 'west' };
const ownEdge = side => edgeSg(side) > 0 ? 's' : 'n';
/* the point of these edges nearest to pt, at least 6" from a corner */
function snapEdge(pt, edges) {
  let best = null;
  for (const e of edges) {
    const [ex, ez] = EDGE[e], c = Math.max(-HALF + 6, Math.min(HALF - 6, ex ? pt.z : pt.x)), x = ex ? ex * HALF : c, z = ez ? ez * HALF : c, d = Math.hypot(pt.x - x, pt.z - z);
    if (!best || d < best.d) best = { x, z, e, d };
  }
  return best;
}
/* a spot for every model of the Warband that enters at this point: [{ id, x, z, walk }], or null when they do not all fit */
function arrivePlan(side, wb, at) {
  const [ex, ez] = EDGE[at.e], ms = waitMen(side, wb).filter(m => m.on == null), en = alive(other(side)).filter(o => o.on == null), out = [];
  const big = m => flag(m, 'warBeast') || flag(m, 'chariot') ? 2 : m.engine ? 1 : 0, cap = ms.find(m => m.captain) || ms.find(m => m.cmd != null) || ms[0];
  if (!cap) return null;
  const order = ms.slice().sort((a, b) => (b === cap) - (a === cap) || big(b) - big(a) || b.r - a.r || a.id - b.id);
  const pos = (u, v) => ({ x: at.x + (ex ? 0 : u) - ex * v, z: at.z + (ez ? 0 : u) - ez * v });
  const foeOK = (m, p) => !en.some(e => Math.hypot(p.x - e.x, p.z - e.z) - e.r - m.r < (hasCZ(e) ? 1 : .06));
  const free = (m, p) => !blockedAt(p.x, p.z, m, 1) && foeOK(m, p) && !out.some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r + m.r + .03);
  const rows = Math.ceil(ms.length / 8);
  for (const m of order) {
    const mv = m.engine ? 4 : Math.max(1, S(m).mv), c = [];
    // the way in is a straight line from a point within 3" of the chosen one
    const cost = (u, v) => {
      const u0 = Math.max(-3, Math.min(3, u)), L = Math.hypot(u - u0, v - m.r); if (L > mv + 1e-6) return 1e9;
      let t = 0; const n = Math.ceil(L / .5);
      for (let k = 1; k <= n; k++) { const q = pos(u0 + (u - u0) * k / n, m.r + (v - m.r) * k / n); if (terrainBlock(q.x, q.z, m.r, 1) || !foeOK(m, q)) return 1e9; t += L / n * costMul(m, q.x, q.z); }
      return t;
    };
    const wide = m === cap ? 0 : 3 + mv, deep = big(m) === 2;
    for (let u = -Math.floor(wide / .25) * .25; u <= wide; u += .25) for (let v = m.r + .01; v <= m.r + mv; v += .25) c.push([u, v, deep ? -v : m === cap ? Math.abs(v - m.r - (rows - 1) * 1.1) : v + Math.abs(u) * .3]);
    c.sort((a, b) => a[2] - b[2]);
    let got = null;
    for (const [u, v] of c) { const p = pos(u, v); if (!free(m, p)) continue; const w = cost(u, v); if (w > mv + 1e-6) continue; got = { id: m.id, x: p.x, z: p.z, r: m.r, walk: w }; break; }
    if (!got) return null;
    out.push(got);
  }
  return out;
}
/* every few inches along these edges: the points where the whole Warband fits */
function arrivePoints(side, wb, edges, step = 3) {
  const out = [];
  for (const e of edges) for (let c = -HALF + 6; c <= HALF - 6 + 1e-6; c += step) { const [ex, ez] = EDGE[e], at = { x: ex ? ex * HALF : c, z: ez ? ez * HALF : c, e }, plan = arrivePlan(side, wb, at); if (plan) out.push(Object.assign(at, { plan })); }
  return out;
}
function comeOn(side, wb, at, plan) {
  const [ex, ez] = EDGE[at.e], cap = capOf(side, wb) || G.models[plan[0].id];
  for (const p of plan) {
    const m = G.models[p.id], big = flag(m, 'warBeast') || flag(m, 'chariot');
    for (const o of [m].concat(G.models.filter(o => o.on === m.id && o.wait))) { o.alive = 1; o.reserve = 0; o.wait = 0; o.arrived = G.turn; o.st = { walked: Math.max(.1, p.walk), entered: 1 }; if (big) { o.st.act = 2; if (o === m) o.st.moved = p.walk; } }
    m.x = p.x; m.z = p.z; m.rot = Math.atan2(-ex, -ez); if (!m.engine) snap(m);
    if (flag(m, 'warBeast')) syncAboard(m);
  }
  const men = plan.map(p => G.models[p.id]);
  for (const o of G.props || []) {
    if (!o.wait || o.owner !== side) continue;
    const by = men.find(m => o.kind === 'mirror' ? m.gear.mirror : m.drumOf === o.id); if (!by) continue;
    o.wait = 0; o.x = by.x; o.z = by.z; if (o.carried) syncDrum(o);
  }
  fixProps(side, wb);
  const T = G.dep && G.dep.tr, h = T && !T.done ? G.models[T.hero] : null;   // A Traitor Within: Gríma comes on with the Hero he hides with
  if (h && h.side === side && h.wb === wb) { const g = G.models[T.id]; T.done = 1; Object.assign(g, { alive: 1, reserve: 0, wait: 0, arrived: G.turn, st: { act: 2, moved: 1 } }); revealTraitor(g, h); refigure(g); }
  for (const m of men) for (const o of [m].concat(G.models.filter(o => o.on === m.id))) refigure(o);
  G.placeW = null; undo = []; clearPrev(); G.ver++; G.cur = null;
  log(`The Warband of ${nm(cap)} arrives from the ${EDGENAME[at.e]} edge.`, side);
  if (!isAI(side)) setSelFor(side, cap.alive && cap.on == null ? cap.id : men[0].id);
  netSnapSoon();
}
/* ---------- the roll ---------- */
const MAELSTROM = { 2: ['foe', 'ns'], 3: ['foe', 'ew'], 4: ['own', 'ns'], 5: ['own', 'ew'], 6: ['own', 'nsew'] };
const edgeWords = es => es === 'ns' ? 'the north or south edge' : es === 'ew' ? 'the east or west edge' : es.length > 2 ? 'any edge' : `the ${EDGENAME[es]} edge`;
const maelWords = (side, v) => v < 2 ? 'the Warband does not arrive this turn' : `${MAELSTROM[v][0] === 'own' ? SIDE[side].naam : 'the opponent'} picks a point on ${edgeWords(MAELSTROM[v][1])}`;
/* rolls for one Warband: { who, edges } when it arrives now, otherwise null */
async function arriveRoll(side, wb) {
  const sd = G.sides[side], cap = capOf(side, wb), name = nm(cap || waitMen(side, wb)[0]), mael = scenOf().arrive === 'maelstrom', M = cap ? might(cap) : 0;
  const plus = ((sd.arrPlus || {})[wb] || 0) + (mael ? 0 : G.turn - 1), need = mael ? 2 : 4, groups = [], title = `Turn ${G.turn} · ${mael ? 'Maelstrom of Battle' : 'Reconnoitre'}`;
  // Find the Halflings (Lurtz): he does not roll, he chooses. Master of Reserves (Guritz) and "Ironfoot has come!" (Iron Hills): 1 up or down
  const picks = mael && cap && cap.uid === 'lurtz', chief = G.models.find(m => m.side === side && flag(m, 'reserves') && (m.alive || m.wait));
  const mod = sd.key === 'IH' || (chief && (chief.alive || chief.wb === wb)) ? 1 : 0;
  let r = 6, from = 1, top = 6, free = 6;
  if (!picks) {
    if (!mael && plus >= 3) { log(`The Warband of ${name} arrives without a roll.`, side); return { who: side, edges: ownEdge(side) }; }
    await rollGate(groups, side, title, { text: `The Warband of ${nm(cap || waitMen(side, wb)[0])} arrives`, need: Math.max(2, need - plus) });
    r = d6(); from = Math.max(1, r + plus - mod); free = Math.min(6, r + plus + mod); top = Math.min(6, free + M);
  }
  let v = picks ? 6 : Math.min(6, r + plus);
  if (isAI(side)) v = window.AI && AI.arriveValue ? AI.arriveValue(side, wb, { from, free, top, need, mael }) : free;
  else if (mael ? top > from : v < need && top >= need) {
    const opts = []; for (let k = Math.min(top, mael ? top : need); k >= from; k--) if (mael || k === need || k === Math.min(6, r + plus)) opts.push(k);
    const how = k => k > free ? `, ${k - free} Might` : k !== Math.min(6, r + plus) && !picks ? ', changed by 1' : '';
    const a = await ask(`<h3>${picks ? 'Find the Halflings' : `The Warband of ${esc(name)}`}</h3><p>${picks ? 'Lurtz chooses how his Warband arrives.' : `The roll is a <b>${r}</b>${plus ? ` (+${plus})` : ''}. ${M ? `The Captain has ${M} Might to raise it.` : ''}`}</p>
      <div class="btnrow col">${opts.map(k => `<button ${k === (picks ? 6 : Math.min(6, r + plus)) ? 'class="seal"' : ''} data-v="${k}">${mael ? `${k}: ${maelWords(side, k)}` : k >= need ? 'The Warband arrives' : 'It stays off the table this turn'}${how(k)}</button>`).join('')}</div>`, side);
    v = +a.v;
  }
  if (v > free) { spendMight(cap, v - free); log(`${nm(cap)} spends ${v - free} Might on the arrival of his Warband.`, side); }
  const ok = v >= need, unpaid = Math.min(v, free);   // the result without Might: the roll, the bonus of the turn and a choice of 1 up or down
  const add = [{ nat: r, mod: unpaid === Math.min(6, r + plus) ? plus : unpaid - r, might: v - unpaid }];
  if (!picks) { groups.push({ label: `Warband of ${name}`, side, dice: [v], add, ok, res: !ok ? 'not yet' : mael ? `${v}: ${edgeWords(MAELSTROM[v][1])}` : 'arrives' }); tray(title, groups); }
  if (sd.arrPlus) delete sd.arrPlus[wb];
  if (!ok) { log(`The Warband of ${name} does not arrive this turn (${v}).`, side); return null; }
  if (mael) log(`The Warband of ${name}: ${maelWords(side, v)} (${v}).`, side);
  return mael ? { who: MAELSTROM[v][0] === 'own' ? side : other(side), edges: MAELSTROM[v][1] } : { who: side, edges: ownEdge(side) };
}
/* At the end of a side's Activation Phase: rolls until a Warband arrives. True when one did (or when its point has yet to be clicked): the same side then
   goes on with those models, and pressing the button again rolls for the next. */
async function arrivals(side) {
  while (arrivalsLeft(side).length) {
    const sd = G.sides[side], wb = arrivalsLeft(side)[0], g0 = G;
    if (!sd.arr || sd.arr.turn !== G.turn) sd.arr = { turn: G.turn, done: [] };
    sd.arr.done.push(wb);
    const go = await arriveRoll(side, wb); if (G !== g0) return true;
    if (!go) continue;
    const pts = arrivePoints(side, wb, go.edges);
    if (!pts.length) { (sd.arrPlus = sd.arrPlus || {})[wb] = 1; log(`There is no room on ${edgeWords(go.edges)} for the whole Warband: it rolls again next turn, with 1 added.`, side); continue; }
    if (isAI(go.who)) { const at = window.AI && AI.arriveAt ? AI.arriveAt(go.who, side, wb, pts) : pts[0]; comeOn(side, wb, at, at.plan); return true; }
    G.placeW = { arrive: 1, id: waitMen(side, wb)[0].id, side, wb, who: go.who, edges: go.edges }; G.ver++; refresh();
    return true;
  }
  return false;
}
function arriveHint() {
  const w = G.placeW, cap = capOf(w.side, w.wb);
  return `Click a point on ${edgeWords(w.edges)} (marked in gold): the ${w.who === w.side ? '' : 'enemy '}Warband of ${nm(cap || G.models[w.id])} arrives there.`;
}
function clickArrive(pt) {
  const w = G.placeW, at = snapEdge(pt, w.edges); if (at.d > 8) return flash('Click nearer to a gold edge.');
  const plan = arrivePlan(w.side, w.wb, at); if (!plan) return flash('There is no room for the whole Warband at that point: pick another.');
  comeOn(w.side, w.wb, at, plan);
  if (G.scouts) { scoutIn(G.models[w.id]); return nextScout(); }
  refresh();
}
function hoverArrive(e, pt) {
  const w = G.placeW, at = snapEdge(pt, w.edges); if (at.d > 8) return;
  const plan = arrivePlan(w.side, w.wb, at);
  prevG.add(loop3(at.x, at.z, .5, plan ? 0xf3e3b5 : 0xd8432f, .95)); for (const p of plan || []) prevG.add(loop3(p.x, p.z, p.r, SIDE[w.side].hex, .9));
  tipShow(e, plan ? 'arrives here' : 'no room here', !plan);
}
/* the table edges that matter now: gold where a Warband may arrive, and in Reconnoitre each army's own edge in its colour */
function arriveMarks() {
  if (!arrives() || G.phase === 'over') return;
  const strip = (e, from, color) => { const [ex, ez] = EDGE[e]; for (const k of [.12, .2, .28]) { const a = HALF - k; selG.add(line3(groundLine([[ex ? ex * a : -from, ez ? ez * a : -from], [ex ? ex * a : from, ez ? ez * a : from]]), color, .95)); } };
  if (scenOf().arrive === 'edge' && (G.phase !== 'deploy' || (G.dep && G.dep.zoneWin))) for (const s of ['good', 'evil']) strip(ownEdge(s), HALF - .2, SIDE[s].hex);
  if (G.placeW && G.placeW.arrive) for (const e of G.placeW.edges) strip(e, HALF - 6, 0xffc760);
}
/* ================= Reconnoitre: leaving by the enemy's edge ================= */
/* the spot from which this model walks off the table this Move, or null. Only a part of its base has to pass the edge. */
function exitSpot(m) {
  if (!G || !m || (G.scen !== 'reconnoitre' && !(G.scen === 'seize_prizes' && artsOf(m).length)) || G.phase !== 'move' || !m || !m.alive || m.engine || m.on != null || m.prone || m.traitor || m.lent || artsOf(m).some(o => o.mt === G.turn)) return null;
  if (m.st.moved || (G.cur !== m.id && canActivate(m, true)) || stoicStand(m)) return null;
  const e = -edgeSg(m.side), budget = moveBudget(m), z = e * (HALF - m.r - .01); if (Math.abs(z - m.z) >= budget) return null;
  for (let k = 0; k < 17; k++) {
    const x = Math.max(-HALF + m.r + .01, Math.min(HALF - m.r - .01, m.x + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .75));
    if (Math.hypot(x - m.x, z - m.z) >= budget || endTether(m, x, z)) continue;
    if (Math.hypot(x - m.x, z - m.z) < .05) return { x, z };
    const p = findPath(m, x, z, 'move'); if (!p.err && p.cost < budget - .01) return { x, z };
  }
  return null;
}
async function exitTable(m, forAI) {
  const sp = exitSpot(m); if (!sp || (busy && !forAI)) return false;
  const must = mustCharge(m) || lustTargets(m)[0] || berserkTarget(m) || forcedCharges(m)[0];
  if (must) { if (!forAI) flash(`${nm(m)} must charge this turn, so he cannot leave.`); return false; }
  if (!await beginActivation(m) || !m.alive || !exitSpot(m)) return false;
  m.st.act = 2; if (G.cur === m.id) G.cur = null;
  const gone = [m].concat(alive().filter(o => o.on === m.id)), arts = artsOf(m);
  for (const o of arts) { o.gone = 1; o.off = m.side; o.carrier = null; }
  if (m.pass) { const p = m.pass.mid != null ? G.models[m.pass.mid] : null; if (p) { p.escaped = ownDominance(p); p.leftWith = 1; } else m.passOut = m.pass.uid; }
  for (const o of gone) {
    o.escaped = ownDominance(o); o.leftWith = 1; o.alive = 0; o.reserve = 1; o.st.act = 2; if (sel === o.id) sel = null;   // reserve: no casualty, and not on the table
    G.powers = G.powers.filter(q => q.caster !== o.id); visLeave(o);
  }
  clearGroup(); undo.length = 0; G.escTurn = G.turn; G.ver++;
  log(arts.length ? `${nm(m)} carries ${arts.map(ART).join(' and ')} off the table by the ${EDGENAME[ownEdge(other(m.side))]} edge!` : `${nm(m)} escapes by the ${EDGENAME[ownEdge(other(m.side))]} edge!`, m.side); refresh(); return true;
}
const escapedN = s => G.models.reduce((n, m) => n + (m.side === s ? (m.escaped || 0) + (m.passOut ? 1 : 0) : 0), 0);
const escapedHeroes = s => G.models.reduce((n, m) => n + (m.side === s ? (m.escaped && isHero(m) ? 1 : 0) + (m.passOut && UNITS[m.passOut].hero ? 1 : 0) : 0), 0);
/* an army with nobody left loses at once, but not when it left by the enemy's edge */
const wipedOut = s => !fielded(s) && !G.models.some(m => m.side === s && m.escaped);
/* ================= Lead from the Front ================= */
/* the Heroes that count at an objective; Sheer Dominance (Smaug) takes them away as it does every other model */
const leadHeroes = (o, side) => sheer(o, other(side), objRange()) ? [] : nearObj(o, side, objRange()).filter(m => isHero(m) && dominance(m) > 0);
function leadPoints(o, side) {
  const us = leadHeroes(o, side), them = leadHeroes(o, other(side)); if (!us.length) return 0;
  return !them.length ? 4 : Math.max(...us.map(tierRank)) > Math.max(...them.map(tierRank)) ? 2 : 0;
}
/* A Time of Heroes (Matched Play Guide p.13): an enemy Hero slain in a Fight gives one Hero of ours in that Fight a spent Might point back */
async function timeOfHeroes(t, src) {
  if (!scenOf().timeOfHeroes || G.phase !== 'fight' || !isHero(t) || (src && src.side === t.side)) return;
  const side = other(t.side), f = G.fights.find(f => !f.done && f[t.side].includes(t.id)) || (src && G.fights.find(f => f[side].includes(src.id) && f[t.side].includes(t.id))); if (!f) return;
  const spent = m => (U(m).mwf || [0])[0] - m.M, hs = f[side].map(i => G.models[i]).filter(m => m.alive && isHero(m) && spent(m) > 0); if (!hs.length) return;
  let h = hs.slice().sort((a, b) => spent(b) - spent(a))[0];
  if (hs.length > 1 && !isAI(side)) { const r = await ask(`<h3>A Time of Heroes</h3><p>${esc(nm(t))} falls. Which Hero in this fight regains a Might point?</p><div class="btnrow col">${hs.map(m => `<button data-v="${m.id}">${esc(nm(m))}: ${m.M} of ${m.M + spent(m)} Might left</button>`).join('')}</div>`, side); h = hs.find(m => m.id === +r.v) || h; }
  h.M++; log(`A Time of Heroes: ${nm(t)} falls, and ${nm(h)} regains a Might point.`, side);
}
/* ================= the scenario's own Victory Points, and its end ================= */
const NEWVP = {
  hold_ground(s, e, add) { const f = objCount(G.obj[0], s, objRange()), n = objCount(G.obj[0], e, objRange()); add(!f ? 0 : f >= 3 * n ? 12 : f >= 2 * n ? 8 : f > n ? 4 : 0, `models near the centre: ${f} against ${n}`); },
  reconnoitre(s, e, add) {
    const f = escapedN(s), n = escapedN(e); add(f >= 3 && f >= 3 * n ? 12 : f >= 2 && f >= 2 * n ? 8 : f > n ? 4 : 0, `models escaped: ${f} against ${n}`);
    const h = escapedHeroes(s); add(Math.min(3, h), `${h} Hero${h === 1 ? '' : 'es'} escaped`);
  },
  lead_from_the_front(s, e, add) { G.obj.forEach((o, i) => { const n = leadPoints(o, s); add(n, `objective ${i ? i + 1 : '1 (centre)'}: ${n === 4 ? 'our Heroes alone' : 'our Hero is of a higher tier'}`); }); }
};
/* No quarter was asked... (The Easterlings): once per game, when the dice would end the battle before they wish it, it is re-rolled */
async function noQuarter(s, r) {
  const sd = G.sides[s]; if (sd.key !== 'EAS' || sd.noQuarter) return false;
  const { vp } = scoreVP(), go = isAI(s) ? vp[s] <= vp[other(s)] : (await ask(`<h3>No quarter was asked...</h3><p>The dice shows a <b>${r}</b>, so the battle would end now with ${vp[s]} Victory Points for you and ${vp[other(s)]} for the enemy. Once per game you may have this dice re-rolled.</p><div class="btnrow"><button class="seal" data-v="y">Re-roll the dice</button><button data-v="n">Let the battle end</button></div>`, s)).v === 'y';
  if (go) { sd.noQuarter = 1; log(`No quarter was asked...: the Easterlings have the ${r} re-rolled.`, s); }
  return go;
}
/* the End Phase: is the battle over? */
async function battleEnds() {
  const sides = ['good', 'evil'];
  if (sides.some(wipedOut)) return true;
  if (scenOf().randomEnd) {
    if (!sides.some(s => G.sides[s].broken || brokenNow(s))) return false;
    await rollGate(null, 'any', 'Does the battle end?', { text: 'An army is Broken: on a 1 or 2 the battle ends', shared: 1 });
    let r = d6(); if (r <= 2) for (const s of sides) if (r <= 2 && await noQuarter(s, r)) r = d6();
    const end = r <= 2; tray(`End of turn ${G.turn}`, [{ label: 'An army is Broken: 1-2 the battle ends', side: 'n', dice: [r], ok: end, res: end ? 'it ends' : 'it goes on' }]);
    log(`An army is Broken: a ${r}, the battle ${end ? 'ends' : 'goes on'}.`); return end;
  }
  if (G.scen === 'seize_prizes') { if (G.obj.every(o => o.gone) || bothLow()) return true; }
  else if (sides.some(s => standing(s) <= G.sides[s].start * .25)) return true;
  if (G.scen === 'reconnoitre' || G.scen === 'seize_prizes') {   // one army has gone: the other may still leave, but nobody has to wait for a battle in which nothing happens
    const left = sides.filter(fielded); if (!left.length) return true;
    if (left.length === 1 && G.turn - (G.escTurn || 0) >= 5) { log('One army has left and the other no longer tries to: the battle ends.'); return true; }
  }
  return false;
}
