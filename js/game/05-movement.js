/* War Table – rules engine, part 5 of 16: Back Away, Make Way, passengers, line of sight, path finding, defended positions. The parts share their names and load in this order (index.html). */
/* Back Away (Rules Manual, Fight Phase): a model that loses a Duel moves a full 1" in a straight line, in any
   direction. It may cross enemy Control Zones, but it may not end in base contact with an enemy, nor cross
   another model, impassable terrain, an obstacle it would have to jump or climb, or the board edge.
   A friendly model that is not Engaged (a supporter, say) may Make Way: it steps aside the least it must to let
   the loser through, and it cannot push anyone else to do so. If no line is open the model is Trapped.
   Returns { x, z, mw: [{ id, x, z }] } (mw: the friends that Make Way and where they go), or null if Trapped. */
const BACK = 1;
function backDirs(l, winners) {
  const foes = alive(other(l.side)).filter(e => touching(e, l)), from = foes.length ? foes : winners;
  const cx = from.reduce((a, m) => a + m.x, 0) / from.length, cz = from.reduce((a, m) => a + m.z, 0) / from.length;
  let dx = l.x - cx, dz = l.z - cz; const L = Math.hypot(dx, dz);
  const base = L < .01 ? 0 : Math.atan2(dx / L, dz / L), out = [0];
  for (let k = 1; k <= 18; k++) out.push(k * Math.PI / 18, -k * Math.PI / 18);   // straight back first, then turning further aside, every 10°
  return out.slice(0, 36).map(da => base + da);
}
// the models that stand in the way of a straight move from (x0, z0) to (x1, z1) by a model of radius r
function inTheWay(m, x0, z0, x1, z1, r, skip) {
  const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1;
  return G.models.filter(o => o.alive && o !== m && !(skip && skip.has(o)) && (() => {
    const t = Math.max(0, Math.min(1, ((o.x - x0) * dx + (o.z - z0) * dz) / L2));
    return Math.hypot(o.x - (x0 + dx * t), o.z - (z0 + dz * t)) < o.r + r - .02;
  })());
}
// is the straight line clear of terrain, the board edge and objective markers (models are checked apart)?
function backLineOk(m, x0, z0, x1, z1) {
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / .02));   // fine steps: a wall band under 0.1" must not be stepped over
  for (let i = 1; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n;
    const r = blockedAt(x, z, m, 1); if (r && r !== 'another model') return false;   // models are checked apart (they may Make Way)
  }
  return true;
}
const clearOfFoes = (m, x, z) => !alive(other(m.side)).some(e => !kin(m, e) && Math.hypot(x - e.x, z - e.z) - e.r - m.r <= .06);
// where a friend standing in the way can step to, the least distance it must, so the loser's line is open
/* Make Way (Rules Manual p.51): up to 1", also when Prone; not when Engaged or kept from moving. Barge: up to the full 3" */
const canMakeWay = o => !engaged(o) && o.on == null && !o.engine && !flag(o, 'warBeast') && !flag(o, 'chariot') && !o.fx.transfix && !o.paralysed && !o.st.knocked;
function makeWaySpot(o, l, x1, z1, taken, max = 1) {
  const dx = x1 - l.x, dz = z1 - l.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const dirs = [[-uz, ux], [uz, -ux], [ux, uz]];
  for (let k = 0; k < 8; k++) dirs.push([Math.sin(k * Math.PI / 4), Math.cos(k * Math.PI / 4)]);
  for (let d = .05; d <= max + .001; d += .05) {
    for (const [ax, az] of dirs) {
      const x = o.x + ax * d, z = o.z + az * d;
      const t = Math.max(0, Math.min(1, ((x - l.x) * dx + (z - l.z) * dz) / (L * L)));
      if (Math.hypot(x - (l.x + dx * t), z - (l.z + dz * t)) < o.r + l.r - .02) continue;   // still in the way
      if (!clearOfFoes(o, x, z) || !backLineOk(o, o.x, o.z, x, z)) continue;
      if (G.models.some(p => p.alive && p !== o && p !== l && Math.hypot(x - p.x, z - p.z) < p.r + o.r - .02)) continue;   // no pushing a third model
      if (taken.some(t => Math.hypot(x - t.x, z - t.z) < t.r + o.r - .02)) continue;
      if (inTheWay(o, o.x, o.z, x, z, o.r, new Set([l])).length) continue;
      return { id: o.id, x, z, r: o.r, d };
    }
  }
  return null;
}
/* every legal Back Away for a loser: a straight line that is free, or one where friends Make Way (straight back first) */
function backAwayAll(l, winners, opts = {}, stop = false) {
  if (l.prone) return [];
  const dirs = backDirs(l, winners), out = [];
  const free = (o) => o.side === l.side && canMakeWay(o) && !(opts.noMakeWay);
  for (const a of dirs) {
    const x = l.x + Math.sin(a) * BACK, z = l.z + Math.cos(a) * BACK;
    if (!clearOfFoes(l, x, z) || !backLineOk(l, l.x, l.z, x, z)) continue;
    const way = inTheWay(l, l.x, l.z, x, z, l.r, null);
    if (!way.length) { out.push({ x, z, mw: [] }); if (stop) break; continue; }
    if (stop && out.length) continue;   // the first Make Way option is enough for the NPC's own choice
    if (!way.every(free)) continue;   // only friends that are not Engaged can Make Way
    // one friend may Make Way; Phalanx (an Infantry loser): up to two friends with Phalanx
    if (way.length > 1 && !(way.length === 2 && flag(l, 'phalanx') && !isCav(l) && way.every(o => flag(o, 'phalanx')))) continue;
    const mw = [];
    for (const o of way) { const sp = makeWaySpot(o, l, x, z, mw); if (!sp) break; mw.push(sp); }
    if (mw.length === way.length) out.push({ x, z, mw: mw.map(({ id, x, z }) => ({ id, x, z })) });
  }
  return out;
}
function backAwaySpot(l, winners, opts = {}) {
  const all = backAwayAll(l, winners, opts, true);
  return all.find(c => !c.mw.length) || all[0] || null;
}
/* the losing player moves the model by hand (Rules Manual p.33-35): a click on one of the gold marks, the legal 1″ lines. The NPC keeps its own choice. No legal line = Trapped, no question. */
function pickBackAway(l, winners, opts = {}) {
  const def = backAwaySpot(l, winners, opts);
  if (isAI(l.side) || window.WT_TEST_BACKAWAY === 'auto') return Promise.resolve(def);
  const all = backAwayAll(l, winners, opts);
  if (!all.length) return Promise.resolve(null);
  // a Make Way is always optional (Rules Manual p.35): when no straight line is free and a friend must step aside, the player
  // may decline and let the model be Trapped
  const askMW = all.every(c => c.mw.length) && !opts.noMakeWay;
  const decide = askMW ? ask(`<h3>Make Way?</h3><p class="sub">${esc(nm(l))} has no free line to Back Away. A friend may Make Way to open one, which is optional.</p><div class="btnrow col"><button data-v="y">Let a friend Make Way</button><button class="seal" data-v="n">Stay put: ${esc(nm(l))} is Trapped</button></div>`, l.side) : Promise.resolve({ v: 'y' });
  return decide.then(r => r.v === 'n' ? null : new Promise(res => {
    G.backPick = { id: l.id, all, res, base: backDirs(l, winners)[0], name: nm(l) };
    syncBackPick(); netSnapSoon();
    $('modal').hidden = true;   // the board must be clickable: the Duel box is shut for the move
    select(l.id);
  }));
}
/* a loser with no line open, whose only way out is over the edge of a drop: where it lands and how far it falls, or null */
function dropSpot(l, winners) {
  if (l.prone) return null;
  for (const a of backDirs(l, winners)) {
    const x = l.x + Math.sin(a) * BACK, z = l.z + Math.cos(a) * BACK;
    if (!clearOfFoes(l, x, z) || inTheWay(l, l.x, l.z, x, z, l.r, null).length) continue;
    let overEdge = false, clear = true;
    for (let i = 1; i <= 10 && clear; i++) {
      const r = blockedAt(l.x + (x - l.x) * i / 10, l.z + (z - l.z) * i / 10, l, 1);
      if (r === 'ledge' || r === 'the edge of the ledge') overEdge = true; else if (r) clear = false;
    }
    if (!clear || !overEdge || blockedAt(x, z, l, 0, null, true)) continue;
    const drop = heightAt(l.x, l.z) - heightAt(x, z);
    if (drop > 0) return { x, z, drop };
  }
  return null;
}
/* move a model that Backs Away (and the friends that Make Way for it) */
function doBackAway(l, sp, notes) {
  for (const w of sp.mw || []) {
    const o = G.models[w.id], x0 = o.x, z0 = o.z; o.x = w.x; o.z = w.z; animPath(o, [[x0, z0], [o.x, o.z]]);
    if (notes) notes.push(`${nm(o)} Makes Way for ${nm(l)}.`);
  }
  const x0 = l.x, z0 = l.z; l.x = sp.x; l.z = sp.z; animPath(l, [[x0, z0], [l.x, l.z]]);
  // the Log is shared online, so both players see where each model went after a Duel
  log(`${nm(l)} backs away${sp.mw && sp.mw.length ? ' (' + sp.mw.map(w => nm(G.models[w.id])).join(', ') + ' make way)' : ''}.`, l.side);
}
/* would this model count as Trapped if its side lost the Duel? The question of A Bond Forged in War and Stoic Fighter, asked before any dice are rolled */
function wouldBeTrapped(m, f) {
  const foes = f[other(m.side)].map(i => G.models[i]).filter(o => o.alive);
  if (!m.alive || !f[m.side].includes(m.id) || !foes.length || flag(m, 'immovable')) return false;
  const B = barrierOf(f); if (B && B.safe && B.d.side === m.side) return false;   // a defender does not have to Back Away
  return !!m.prone || (!flag(m, 'agility') && !backAwaySpot(m, foes) && !dropSpot(m, foes));
}
/* "We cannot get out, they are coming.": Moria Goblins fighting an enemy that would be Trapped gain +1 Fight */
function cannotGetOut(f) {
  const out = new Set();
  for (const side of ['good', 'evil']) {
    if (G.sides[side].key !== 'MO') continue;
    const mine = f[side].map(i => G.models[i]).filter(m => m.alive), foes = f[other(side)].map(i => G.models[i]).filter(m => m.alive);
    const B = barrierOf(f); if (B && B.safe && B.d.side !== side) continue;   // a defender does not have to Back Away
    for (const g of mine.filter(mGoblin)) if (foes.some(e => touching(e, g) && !flag(e, 'immovable') && (e.prone || !backAwaySpot(e, mine)))) out.add(g.id);
  }
  return out;
}
/* Warg Marauder: a Goblin falls; the owner chooses which (the NPC keeps the shield Goblin longest) */
async function marauderLoss(t) {
  const g = t.gob; let k = g.bows ? 'bow' : 'sh';
  if (g.sh && g.bows && !isAI(t.side)) k = (await ask(`<h3>${esc(nm(t))}</h3><p>A Goblin falls from the Warg. Which one?</p><div class="btnrow"><button data-v="bow">A Goblin with a bow (${g.bows} left)</button><button data-v="sh">The Goblin with the shield (+1 Defence)</button></div>`, t.side)).v === 'sh' ? 'sh' : 'bow';
  if (k === 'sh') g.sh = 0; else g.bows--;
  log(`${nm(t)}: the Goblin with ${k === 'sh' ? 'the shield' : 'a bow'} falls (${t.w} left on the Warg).`, t.side);
  G.ver++;
}
/* the Warg is slain: every Goblin still riding dismounts as a Goblin Warrior and rolls on the Thrown Rider chart */
/* the Goblins of a Warg Marauder on foot; at: where the first one is put when they dismount */
/* ---------- Passengers (Rules Manual p.135) ----------
   Pippin with Gandalf, Merry with Éowyn, Gimli with Legolas. While he rides, the Passenger is a part of the rider's model (m.pass) and the rider may spend his Might, Will
   and Fate; the points spent first are counted as the Passenger's. He counts as a model of his own. Hits on the rider strike him on a 1-3. When the
   rider Dismounts, is slain or loses his Mount, the Passenger becomes a model of his own. */
const passOn = m => m.pass && isCav(m) ? m.pass : null;
const passD = p => UNITS[p.uid].stats[4] + (p.uid === 'merry' ? 1 : 0);   // Merry has a shield
const passLeft = (m, k) => Math.max(0, Math.min(m.pass[k], (m[k] || 0) - m.pass.own[k]));
/* a model that starts the game as a Passenger (Gimli): it waits off the table (reserve) until the rider sets it down */
function seatPassenger(m, n) {
  m.pass = { uid: n.uid, mid: n.id, w: n.w, M: n.M, W: n.W, F: n.F, own: { M: m.M, W: m.W, F: m.F } };
  m.M += n.M; m.W += n.W; m.F += n.F; m.F0 = m.F; n.alive = 0; n.reserve = 1; n.captain = 0; refigure(m);
  const wb = n.wb; for (const o of G.models) if (o.side === m.side && o.wb === wb) o.wb = m.wb;   // his followers deploy round the horse he rides on
}
function takePassenger(m) {
  const p = m.pass, left = { M: passLeft(m, 'M'), W: passLeft(m, 'W'), F: passLeft(m, 'F') };
  for (const k of ['M', 'W', 'F']) m[k] -= left[k];
  m.pass = null; delete m.gear[p.uid];
  return Object.assign({}, p, left);
}
/* the Passenger gets down (or is thrown): a model of his own, next to where the Mount stands */
function passengerOff(m) {
  const cx = m.x, cz = m.z, R = m.r, p = takePassenger(m), n = p.mid != null ? G.models[p.mid] : makeModel(m.side, p.uid, m.wb, p.uid === 'merry' ? [UNITS.merry.opts.find(o => o.id === 'sh')] : []);
  n.w = p.w; n.M = p.M; n.W = p.W; n.F = p.F; if (p.mid != null) { n.alive = 1; n.reserve = 0; n.st = {}; } else n.tier = 'independent'; n.rot = m.rot; n.x = cx + 30; n.z = cz;
  spot: for (let ring = 0; ring < 6; ring++) for (let k = 0; k < 24; k++) { const d = R + n.r + .02 + ring * .8, a = k / 24 * Math.PI * 2, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; if (!blockedAt(x, z, n, 1) && clearOfFoes(n, x, z)) { n.x = x; n.z = z; break spot; } }
  refigure(n); if (m.alive) refigure(m); G.ver++;
  return n;
}
/* a Wound on a Passenger: his own Fate Points first */
async function woundPassenger(t, src, groups, opt) {
  const p = t.pass, who = UNITS[p.uid].name;
  while (passLeft(t, 'F') > 0) {
    if (!(await askFate(t, 'hero'))) break;
    t.F--; hurt(t); const f = d6(), ok = f >= 4; groups.push({ label: `Fate ${who}`, side: t.side, dice: [f], ok, res: ok ? 'saved' : 'failed' });
    if (ok) { log(`${who} escapes a Wound thanks to Fate.`, t.side); return; }
  }
  hurt(t, opt.slay || opt.morgul ? p.w : 1); p.w = opt.slay || opt.morgul ? 0 : p.w - 1; if (p.w <= 0 && UNITS[p.uid].hero) hurt(t, passLeft(t, 'F'));
  if (p.w > 0) return log(`${who} is wounded (${p.w} left).`, t.side);
  takePassenger(t); if (p.mid != null) { G.models[p.mid].reserve = 0; G.models[p.mid].w = 0; } else G.sides[t.side].passLost = (G.sides[t.side].passLost || 0) + 1;
  if (src) src.kills++;
  log(`${who} is slain in the saddle behind ${nm(t)}.`, t.side); refigure(t); G.ver++;
}
/* a Passenger who gets down may Move no further this phase; Gimli ("Legolas & Gimli") may Activate as normal once Legolas has finished */
function setDown(n, m) { n.st.dismounted = 1; if (n.uid === 'gimli') n.st.after = m.id; else n.st.act = 2; }
/* "Back on your horses" (Road to Helm's Deep): at the end of an Infantry Hero's Move (not Gimli's), a friendly Cavalry Warrior in base contact who is not
   Engaged may give the Hero his horse. They change places; the Hero rides a standard horse. */
const horseOffers = m => armyOf(m) !== 'RH' || !isHero(m) || !m.alive || isCav(m) || m.uid === 'gimli' || m.prone || !m.st.moved && !m.st.walked ? []
  : alive(m.side).filter(o => o !== m && isCav(o) && !isHero(o) && !engaged(o) && touching(m, o));
function takeHorse(m, o) {
  const at = { x: o.x, z: o.z, rot: o.rot };
  m.mount = { key: 'horse', w: o.mount.w, alive: 1, F: 0 }; o.mount = null; delete o.gear.lance;
  Object.assign(o, { x: m.x, z: m.z, rot: m.rot }); Object.assign(m, at);
  for (const q of [m, o]) { sizeModel(q); refigure(q); snap(q); }
  undo.length = 0; G.ver++; log(`${nm(o)} gives ${nm(m)} his horse.`, m.side);
}
function marauderSplit(t, at) {
  const g = t.gob, kit = [], cx = t.x, cz = t.z; t.gob = null;
  if (g.sh) kit.push('sh'); for (let i = 0; i < g.bows; i++) kit.push('bow');
  t.uid = 'gob_w'; t.mount = null; t.w = t.wMax = 1; t.gear = kit[0] === 'sh' ? { shield: 1 } : { missile: 'orcbow' }; sizeModel(t); refigure(t);
  if (at) { t.x = at.x; t.z = at.z; }   // dismounting: placed beside the Warg
  const riders = [t];
  for (const opt of kit.slice(1)) {
    const n = makeModel(t.side, 'gob_w', t.wb, [UNITS.gob_w.opts.find(o => o.id === opt)], { fromMarauder: t.id });
    n.x = t.x + 30; n.z = t.z;
    spot: for (let ring = 0; ring < 4; ring++) for (let k = 0; k < 16; k++) { const d = t.r + n.r + .05 + ring * 1.05, ang = k / 16 * Math.PI * 2 + ring * .2, x = cx + Math.sin(ang) * d, z = cz + Math.cos(ang) * d; if (!blockedAt(x, z, n, 1) && (!at || clearOfFoes(n, x, z))) { n.x = x; n.z = z; break spot; } }
    n.rot = t.rot;
    G.sides[t.side].start++; refigure(n); riders.push(n);
  }
  return riders;
}
async function marauderThrown(t, groups) {
  const riders = marauderSplit(t);
  log(`The Warg Marauder’s Warg is slain: ${riders.length} Goblin${riders.length > 1 ? 's' : ''} tumble${riders.length > 1 ? '' : 's'} to the ground.`, t.side);
  for (const m of riders) {
    await rollGate(groups, m.side, 'Thrown Rider Test', { text: 'The Goblins of the Warg Marauder', n: riders.length });
    const r = d6();
    if (r === 1) { groups.push({ label: `Thrown Rider ${nm(m)}`, side: m.side, dice: [r], ok: false, res: 'Knocked Flying' }); m.prone = 1; m.st.knocked = 1; setProne(m); await woundRoll({ str: 3, tgt: m, groups, label: 'Fall S3' }); }
    else if (r < 6) { groups.push({ label: `Thrown Rider ${nm(m)}`, side: m.side, dice: [r], ok: false, res: 'cannot act this turn' }); m.st.knocked = 1; }
    else groups.push({ label: `Thrown Rider ${nm(m)}`, side: m.side, dice: [r], ok: true, res: 'leaps into action' });
  }
  G.ver++;
}
/* Death-touch (Ashrak): a model wounding him, or wounded by him, in Combat is Paralysed on a 4+ */
async function deathTouch(m, groups) {
  if (!m.alive || m.paralysed) return;
  await rollGate(groups, m.side, 'Death-touch', { text: `${nm(m)} is Paralysed on a 4+` });
  const r = d6(), ok = r >= 4;
  groups.push({ label: `Death-touch: ${nm(m)} (4+)`, side: m.side, dice: [r], ok: !ok, res: ok ? 'Paralysed' : 'shrugs it off' });
  if (ok && !await steadfast(m, 'the Death-touch', groups)) paralyse(m);
}
function paralyse(m) {
  if (!m.alive) return;
  m.paralysed = 1; m.fx.transfix = 1; if (G.cur === m.id) G.cur = null;
  if (isCav(m)) knockDown(m); else if (!flag(m, 'immovable')) { m.prone = 1; setProne(m); }
  log(`${nm(m)} is Paralysed.`, m.side); G.ver++;
}
/* end of the End Phase: a Paralysed model recovers on a 6; then each friend in base contact may roll, one at a time */
async function paralyseRecover() {
  for (const m of alive().filter(m => m.paralysed)) {
    const groups = [];
    await rollGate(groups, m.side, 'Recover from Paralysis', { text: nm(m), need: 6 });
    let r = d6(); const was = r; if (r < 6 && isHero(m) && might(m) >= 6 - r) r = await askMight(m, r, 6, 'Recover from Paralysis');
    let ok = r >= 6; groups.push({ label: `Paralysed: ${nm(m)} (6)`, side: m.side, dice: [r], ...raised(was, r), ok, res: ok ? 'recovers' : 'still Paralysed' });
    for (const o of alive(m.side).filter(o => o !== m && touching(o, m) && !o.paralysed)) {
      if (ok) break;
      let q = d6(); const qWas = q; if (q < 6 && isHero(o) && might(o) >= 6 - q) q = await askMight(o, q, 6, `Rouse ${nm(m)}`);
      ok = q >= 6; groups.push({ label: `${nm(o)} tries to rouse ${nm(m)} (6)`, side: m.side, dice: [q], ...raised(qWas, q), ok, res: ok ? 'recovers' : 'no' });
    }
    tray('Paralysis', groups);
    if (ok) { m.paralysed = 0; m.bagged = 0; m.fx.transfix = 0; log(`${nm(m)} is no longer Paralysed.`, m.side); }
    else m.fx.transfix = 1;
    G.ver++;
  }
}
function songTarget(c, k, t) {
  if (k === 'hymn' ? t.side !== c.side : t.side === c.side) return k === 'hymn' ? 'choose a friend' : 'choose an enemy';
  if (warded(t, c.side)) return 'protected by the Valar';
  if (edge(c, t) > 12) return 'out of range (12″)';
  if (k === 'madrigal' && engaged(t)) return 'is in combat';
  if (k === 'madrigal' && flag(t, 'immovable')) return 'cannot be moved (Immovable Object)';
  if (t !== c && !canSee(c, t)) return 'no line of sight';
  return '';
}
/* Superior Intellect passes every Intelligence Test */
function intAuto(t, groups) { if (!flag(t, 'intellect')) return false; groups.push({ label: `Intelligence ${nm(t)}: Superior Intellect`, side: t.side, dice: [], ok: true, res: 'passed' }); return true; }
function intTest(t, groups) {
  if (intAuto(t, groups)) return true;
  const fog = G.powers.some(p => p.key === 'fog' && G.models[p.caster].alive && G.models[p.caster].side !== t.side && edge(G.models[p.caster], t) <= 6) ? 1 : 0;
  const eye = eyeNear(t) ? 1 : 0, ally = alliance(t);
  const r = [d6(), d6()], need = S(t).i, ok = r[0] + r[1] - fog - eye + ally >= need;
  groups.push({ label: `Intelligence ${nm(t)} ${need}+${fog ? ' -1 Fog' : ''}${eye ? ' -1 the Great Eye' : ''}${ally ? ' +1 Birth of an Alliance' : ''}`, side: t.side, dice: r, ok, res: ok ? 'passed' : 'failed' });
  return ok;
}
/* the click before an Intelligence Test that is really rolled */
const intGate = (t, groups) => flag(t, 'intellect') ? null : rollGate(groups, t.side, 'Intelligence Test', { text: nm(t), need: S(t).i, n: 2 });
async function singSong(m, k, t) {
  G.pick = null; m.st.sang = 1; const groups = [];
  if (k === 'hymn') { t.fx.hymn = 1; log(`${nm(m)} sings the Hymn of Elbereth: ${nm(t)} fears nothing this turn.`, m.side); }
  if (k === 'lay') { const n = alive(m.side).filter(o => edge(o, m) <= 3 || o === m); for (const o of n) o.fx.lay = 1; log(`${nm(m)} sings the Lay of Gondolin: ${n.length} model${n.length > 1 ? 's' : ''} now cause Terror.`, m.side); }
  if (k === 'madrigal') {
    log(`${nm(m)} sings the Eldamar Madrigal to ${nm(t)}.`, m.side);
    await intGate(t, groups);
    if (intTest(t, groups)) log(`${nm(t)} shakes off the song.`, t.side);
    else {
      tray('Enchanting Song', groups);
      G.compel = { caster: m.id, target: t.id, full: 1 }; G.ver++;
      if (isAI(m.side) && window.AI) { const d = AI.compelTarget(t, true); if (d) await doCompel(d.x, d.z); else G.compel = null; }
      else flash(`Click where ${nm(t)} must go (max ${fmt(S(t).mv)}; not next to your models).`);
      refresh(); return;
    }
  }
  tray('Enchanting Song', groups); G.ver++; refresh();
}
function showScore() {
  const { vp, rows } = scoreVP();
  ask(`<h3>${esc(scenOf().name)} · score now</h3><p class="muted">${esc(scenOf().about || '')} These points count if the battle ended right now.</p>
    <div class="cols">${['good', 'evil'].map(s => `<div class="col ${s}"><h4>${SIDE[s].naam}: ${vp[s]} points</h4><p>${rows[s].map(([t, n]) => `${esc(t)}: ${n}`).join('<br>') || 'no points'}</p></div>`).join('<div class="vs">·</div>')}</div>
    <div class="btnrow"><button class="seal" data-v="ok">Close</button></div>`, 'local');
}
/* 3D markers */
const objG = new THREE.Group(); scene.add(objG);
let objSig = '';
function objMesh(o) {
  const top = new THREE.Group(), g = new THREE.Group(), y = heightAt(o.x, o.z);
  g.position.set(o.x, y, o.z); top.add(g);
  const stone = M(0x8d877c, { roughness: .95, flatShading: true }), dark = M(0x4f4a43, { roughness: 1, flatShading: true });
  if (o.kind === 'unholy') { // where a Nazgûl of Dol Guldur fell: a torn black shroud and a cold light
    if (o.gone) return top;
    const cloth = M(0x14161a, { roughness: 1, side: THREE.DoubleSide }), cold = M(0x9fd8c8, { emissive: 0x3f8f7c, roughness: .4 });
    g.add(part(new THREE.CylinderGeometry(o.r * .9, o.r, .05, 20), cloth, 0, .03, 0));
    for (let i = 0; i < 5; i++) { const a = i * 1.26, c = part(new THREE.ConeGeometry(.16, .22 + (i % 3) * .08, 5, 1, true), cloth, Math.sin(a) * .24, .13, Math.cos(a) * .24); c.rotation.z = Math.sin(a) * .5; c.rotation.x = Math.cos(a) * .5; g.add(c); }
    g.add(part(new THREE.SphereGeometry(.07, 10, 8), cold, 0, .3, 0));
  } else if (o.kind === 'shards') { // the broken blade of Narsil lying in the grass
    if (o.gone) return top;
    const steel = M(0xd9dde2, { metalness: .9, roughness: .25 }), gold = M(0xd6ad52, { metalness: .9, roughness: .3 }), grip = M(0x3a281a, { roughness: .8 });
    g.add(part(new THREE.BoxGeometry(.07, .025, .5), steel, 0, .03, .1, 0, .2, 0));
    g.add(part(new THREE.BoxGeometry(.24, .04, .05), gold, -.05, .04, -.17, 0, .2, 0));
    g.add(part(new THREE.CylinderGeometry(.022, .022, .2, 8), grip, -.08, .04, -.3, Math.PI / 2, 0, .2));
    for (let i = 0; i < 4; i++) g.add(part(new THREE.BoxGeometry(.05, .02, .12 + i * .03), steel, .2 + Math.sin(i * 2.1) * .12, .02, .25 + Math.cos(i * 1.7) * .14, 0, i * 1.3, 0));
  } else if (o.kind === 'mirror' && o.gone) {
    const pale = M(0xd8d2c2, { roughness: .8 }), silver = M(0xc9ccd0, { metalness: .8, roughness: .3 });
    g.add(part(new THREE.CylinderGeometry(.55, .7, .14, 14), pale, 0, .07, 0));
    g.add(part(new THREE.CylinderGeometry(.12, .2, .3, 10), pale, 0, .28, 0, .2, 0, .15));
    for (let i = 0; i < 7; i++) { const sh = part(new THREE.TetrahedronGeometry(.09 + (i % 3) * .03), silver, Math.sin(i * 2.3) * .45, .16, Math.cos(i * 2.3) * .45, i, i * .7, 0); g.add(sh); }
  } else if (o.kind === 'mirror' && window.FigModel && FigModel.prop('galadriel', 'mirror', o.r)) {
    g.add(FigModel.prop('galadriel', 'mirror', o.r));
  } else if (o.kind === 'mirror') {
    const silver = M(0xc9ccd0, { metalness: .8, roughness: .3 }), pale = M(0xd8d2c2, { roughness: .8 }), water = M(0x30465c, { metalness: .2, roughness: .05, emissive: 0x0c1a2a });
    g.add(part(new THREE.CylinderGeometry(.55, .7, .14, 14), pale, 0, .07, 0));
    g.add(part(new THREE.CylinderGeometry(.12, .2, .55, 10), pale, 0, .4, 0));
    g.add(part(new THREE.CylinderGeometry(.6, .3, .2, 18), silver, 0, .76, 0));
    g.add(part(new THREE.CylinderGeometry(.53, .53, .02, 18), water, 0, .86, 0));
    g.add(part(new THREE.TorusGeometry(.6, .025, 6, 28), silver, 0, .86, 0, Math.PI / 2));
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const l = part(new THREE.SphereGeometry(.07, 8, 6), M(0x4f6a3a, { roughness: .6 }), Math.sin(a) * .2, .4, Math.cos(a) * .2); l.scale.set(.5, 1.6, .25); l.rotation.y = a; g.add(l); }
  } else if (o.kind === 'drum') {
    if (o.carried) return top;
    const wood = M(0x3a2618, { roughness: .85 }), hide = M(0xb5a07a, { roughness: .9 }), iron = M(0x3c3834, { metalness: .6, roughness: .5 }), bone = M(0xd9ceb4, { roughness: .7 });
    if (o.gone) {
      for (let i = 0; i < 6; i++) { const b = part(new THREE.BoxGeometry(.5, .06, .1), wood, Math.sin(i * 1.7) * .3, .05, Math.cos(i * 2.3) * .3); b.rotation.y = i * 1.2; g.add(b); }
      g.add(part(new THREE.TorusGeometry(.4, .03, 4, 16, 4), iron, 0, .05, 0, Math.PI / 2));
    } else {
      for (const s of [-1, 1]) { g.add(part(new THREE.BoxGeometry(.08, .95, .08), wood, s * .48, .48, 0)); g.add(part(new THREE.ConeGeometry(.04, .14, 4), bone, s * .48, 1.0, 0)); }
      g.add(part(new THREE.BoxGeometry(1.04, .07, .08), wood, 0, .93, 0));
      const d = new THREE.Group(); d.position.y = .52; g.add(d);
      d.add(part(new THREE.CylinderGeometry(.4, .4, .62, 18), wood, 0, 0, 0, 0, 0, Math.PI / 2));
      for (const s of [-1, 1]) { d.add(part(new THREE.CylinderGeometry(.41, .41, .02, 18), hide, s * .32, 0, 0, 0, 0, Math.PI / 2)); d.add(part(new THREE.TorusGeometry(.4, .02, 4, 18), iron, s * .22, 0, 0, 0, Math.PI / 2, 0)); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; d.add(part(new THREE.BoxGeometry(.62, .02, .02), M(0x2a1e14), 0, Math.sin(a) * .405, Math.cos(a) * .405)); }
    }
  } else if (o.kind === 'greatEye') { // the Great Eye: a lidless eye of fire, wreathed in flame, on a 25mm base of black rock
    const rock = M(0x1e1a18, { roughness: 1, flatShading: true }), fire = M(0xff6a14, { emissive: 0xff5a0a, emissiveIntensity: 1.4, roughness: .4 }), gold = M(0xffc04a, { emissive: 0xffb030, emissiveIntensity: 1.5 }), slit = M(0x050303, { roughness: 1 });
    g.add(part(new THREE.CylinderGeometry(.48, .5, .1, 16), rock, 0, .05, 0));
    const ey = new THREE.Group(); ey.position.y = .75; g.add(ey); ey.userData.spin = 1;
    const ball = part(new THREE.SphereGeometry(.3, 16, 12), fire, 0, 0, 0); ball.scale.set(1.5, .7, .35); ey.add(ball);
    const iris = part(new THREE.SphereGeometry(.2, 14, 10), gold, 0, 0, .06); iris.scale.set(1.2, .62, .3); ey.add(iris);
    ey.add(part(new THREE.BoxGeometry(.05, .26, .05), slit, 0, 0, .13));
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const f = part(new THREE.ConeGeometry(.06, .3, 5), fire, Math.cos(a) * .48, Math.sin(a) * .24, 0, 0, 0, a - Math.PI / 2); ey.add(f); }
    g.add(part(new THREE.CylinderGeometry(.04, .07, .55, 6), rock, 0, .35, 0));
  } else if (o.kind === 'dwarfMirror') { // a polished disc of silver in a frame of angular Dwarf stonework, tilted to the light
    if (o.gone) return top;
    const silver = M(0xe6ecf2, { metalness: .95, roughness: .08, emissive: 0x3a4a5a, emissiveIntensity: .5 }), carved = M(0x5d6470, { roughness: .8, flatShading: true }), gold = M(0xc79a3c, { metalness: .85, roughness: .3 });
    g.add(part(new THREE.CylinderGeometry(.76, .8, .12, 8), carved, 0, .06, 0), part(new THREE.CylinderGeometry(.42, .58, .16, 8), carved, 0, .2, 0));
    for (const s of [-1, 1]) { g.add(part(new THREE.BoxGeometry(.14, 1.1, .2), carved, s * .62, .75, 0)); g.add(part(new THREE.ConeGeometry(.13, .22, 4), gold, s * .62, 1.41, 0)); }
    const disc = new THREE.Group(); disc.position.y = .92; disc.rotation.x = -.35; g.add(disc);
    disc.add(part(new THREE.CylinderGeometry(.5, .5, .05, 8), silver, 0, 0, 0, Math.PI / 2), part(new THREE.TorusGeometry(.5, .05, 4, 8), gold, 0, 0, 0));
  } else if (o.kind === 'campfire' && window.FigModel && FigModel.prop('campfire', 'fire', o.r)) {
    g.add(FigModel.prop('campfire', 'fire', o.r));
  } else if (o.kind === 'campfire') { // a ring of stones, burning logs, and the pot over them
    const log0 = M(0x3a2416, { roughness: 1 }), ember = M(0x7a2a08, { emissive: 0xff5a12, emissiveIntensity: 1.1, roughness: 1 }), fl = M(0xffa030, { emissive: 0xff7a18, emissiveIntensity: 1.5 }), iron = M(0x26242a, { metalness: .6, roughness: .5 });
    g.add(part(new THREE.CylinderGeometry(o.r, o.r, .06, 28), dark, 0, .03, 0), part(new THREE.CylinderGeometry(.8, .85, .05, 16), ember, 0, .08, 0));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.add(part(new THREE.DodecahedronGeometry(.18 + (i % 3) * .03, 0), stone, Math.sin(a) * 1.05, .14, Math.cos(a) * 1.05)); }
    for (let i = 0; i < 5; i++) g.add(part(new THREE.CylinderGeometry(.08, .1, 1.3, 7), log0, 0, .24, 0, Math.PI / 2 - .25, i * 1.26, 0));
    for (let i = 0; i < 7; i++) g.add(part(new THREE.ConeGeometry(.14, .6 + (i % 3) * .2, 6), fl, Math.sin(i * 2.4) * .28, .5, Math.cos(i * 2.4) * .28));
    for (const s of [-1, 1]) g.add(part(new THREE.CylinderGeometry(.05, .06, 1.7, 6), log0, s * 1.15, .88, 0));
    g.add(part(new THREE.CylinderGeometry(.04, .04, 2.5, 6), log0, 0, 1.68, 0, 0, 0, Math.PI / 2), part(new THREE.SphereGeometry(.36, 14, 10, 0, Math.PI * 2, Math.PI / 2.4), iron, 0, 1.32, 0));
  } else if (o.kind === 'livestock') { // a sheep on a patch of grass
    if (o.gone) return top;
    const wool = M(0xe6e0d0, { roughness: 1, flatShading: true }), face = M(0x3a332c, { roughness: .9 });
    g.add(part(new THREE.CylinderGeometry(.47, .5, .06, 16), M(0x5a6a34, { roughness: 1 }), 0, .03, 0));
    const b = part(new THREE.IcosahedronGeometry(.25, 1), wool, 0, .42, -.03); b.scale.set(.85, .85, 1.25); g.add(b);
    g.add(part(new THREE.SphereGeometry(.1, 8, 6), face, 0, .5, .33), part(new THREE.SphereGeometry(.09, 7, 5), wool, 0, .58, .28));
    for (const [x, z] of [[-.12, -.18], [.12, -.18], [-.12, .14], [.12, .14]]) g.add(part(new THREE.CylinderGeometry(.03, .025, .26, 5), face, x, .18, z));
  } else if (o.kind === 'stash') { // stolen goods: a sack, a small chest and a few coins
    if (o.gone) return top;
    const sack = M(0xa58f66, { roughness: 1, flatShading: true }), wood = M(0x6a4326, { roughness: .9 }), gold = M(0xd6ad52, { metalness: .9, roughness: .28, emissive: 0x3a2a08 });
    g.add(part(new THREE.CylinderGeometry(.47, .5, .06, 16), dark, 0, .03, 0), part(new THREE.BoxGeometry(.36, .22, .26), wood, .14, .17, .1), part(new THREE.BoxGeometry(.05, .24, .28), gold, .14, .18, .1));
    const s = part(new THREE.SphereGeometry(.2, 9, 7), sack, -.16, .2, -.1); s.scale.set(1, 1.2, 1); g.add(s, part(new THREE.ConeGeometry(.07, .14, 7), sack, -.16, .47, -.1, Math.PI));
    for (let i = 0; i < 5; i++) g.add(part(new THREE.CylinderGeometry(.06, .06, .02, 10), gold, Math.sin(i * 1.9) * .3, .07, .26 + Math.cos(i * 2.3) * .1));
  } else if (o.kind === 'nest') { // a ring of charred bones and stones around three great eggs
    const bone = M(0xd9ceb4, { roughness: .7 }), egg = M(0x6b5a45, { roughness: .5, metalness: .1 });
    g.add(part(new THREE.CylinderGeometry(.48, .5, .06, 14), dark, 0, .03, 0));
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; g.add(part(new THREE.BoxGeometry(.32, .05, .06), i % 2 ? bone : stone, Math.sin(a) * .38, .09, Math.cos(a) * .38, 0, a + 1.2, .2)); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .4, e = part(new THREE.SphereGeometry(.11, 10, 8), egg, Math.sin(a) * .12, .16, Math.cos(a) * .12); e.scale.set(1, 1.35, 1); g.add(e); }
  } else if (o.kind === 'gold') { // a little heap of coins and a cup, floating over the head of its bearer
    if (o.gone) return top;
    const gold = M(0xd6ad52, { metalness: .9, roughness: .28, emissive: 0x3a2a08 });
    const c = o.carrier != null ? G.models[o.carrier] : null, up = c ? c.height + .45 : 0;
    for (let i = 0; i < 7; i++) g.add(part(new THREE.CylinderGeometry(.09, .09, .02, 12), gold, Math.sin(i * 2.1) * .12, up + .02 + (i % 4) * .025, Math.cos(i * 2.1) * .12, (i % 3) * .2, 0, (i % 2) * .3));
    g.add(part(new THREE.CylinderGeometry(.07, .04, .16, 10), gold, .05, up + .12, -.04));
  } else if (o.art && o.gone) return top;
  else if (o.art && o.found) {   // the Artefact itself: a jewelled casket, over the head of its bearer or on the ground
    const c = o.carrier != null ? G.models[o.carrier] : null, up = c ? c.height + .45 : 0, gold = M(0xd6ad52, { metalness: .9, roughness: .28, emissive: 0x3a2a08 }), gem = M(0x4fd0c0, { emissive: 0x1f8f86, emissiveIntensity: .9, roughness: .2 });
    if (!c) g.add(part(new THREE.CylinderGeometry(OBJR, OBJR, .05, 16), dark, 0, .03, 0));
    g.add(part(new THREE.BoxGeometry(.44, .2, .28), M(0x5a2f1c, { roughness: .6 }), 0, up + .17, 0), part(new THREE.CylinderGeometry(.14, .14, .44, 12, 1, false, 0, Math.PI), gold, 0, up + .27, 0, 0, 0, Math.PI / 2));
    for (const x of [-.17, .17]) g.add(part(new THREE.BoxGeometry(.05, .22, .3), gold, x, up + .17, 0));
    g.add(part(new THREE.OctahedronGeometry(.08, 0), gem, 0, up + .46, 0));
  } else if (o.kind === 'obj') {
    g.add(part(new THREE.CylinderGeometry(OBJR, OBJR * 1.08, .12, 7), dark, 0, .06, 0));
    const st = part(new THREE.CylinderGeometry(.12, .2, 1.1, 5), stone, 0, .62, 0); st.rotation.z = .06; g.add(st);
    g.add(part(new THREE.DodecahedronGeometry(.14, 0), stone, .26, .16, .1), part(new THREE.DodecahedronGeometry(.1, 0), stone, -.22, .13, -.16));
    const rune = part(new THREE.PlaneGeometry(.12, .5), M(0xd9c79a, { emissive: 0x5a4826, roughness: .8 }), 0, .66, .135); g.add(rune);
  } else if (!o.gone) {
    const wood = M(0x7a5a38, { roughness: .9 }), band = M(0x3e3226, { roughness: .8 }), sack = M(0xb5a079, { roughness: 1 });
    g.add(part(new THREE.BoxGeometry(.62, .46, .5), wood, -.18, .23, .05), part(new THREE.BoxGeometry(.66, .05, .54), band, -.18, .3, .05));
    g.add(part(new THREE.BoxGeometry(.42, .34, .4), wood, -.12, .63, .02));
    for (const [bx, bz] of [[.38, -.2], [.42, .3]]) { g.add(part(new THREE.CylinderGeometry(.19, .17, .5, 10), wood, bx, .25, bz)); g.add(part(new THREE.TorusGeometry(.185, .02, 4, 14), band, bx, .37, bz, Math.PI / 2)); g.add(part(new THREE.TorusGeometry(.18, .02, 4, 14), band, bx, .13, bz, Math.PI / 2)); }
    const s = part(new THREE.SphereGeometry(.2, 8, 6), sack, -.5, .16, -.32); s.scale.set(1, .7, 1.2); g.add(s);
  } else {
    const ash = M(0x2a2420, { roughness: 1 }), ember = M(0x3a2216, { emissive: 0x7a2a08, roughness: 1 });
    g.add(part(new THREE.CylinderGeometry(SUPR * .9, SUPR, .05, 12), ash, 0, .03, 0));
    for (let i = 0; i < 6; i++) { const b = part(new THREE.BoxGeometry(.5, .06, .08), i % 2 ? ember : ash, Math.sin(i) * .25, .08 + i * .015, Math.cos(i * 2) * .25); b.rotation.y = i * 1.1; g.add(b); }
  }
  const ring = loop3(o.x, o.z, o.r + (o.kind === 'obj' && o.carrier == null ? objRange() : .05), 0xf3e3b5, o.kind === 'obj' ? .35 : .6); top.add(ring); top.userData.ring = ring;
  for (const c of g.children) if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; }
  return top;
}
function vineMesh(p) {
  const g = new THREE.Group(), y = heightAt(p.x, p.z), green = M(0x3f5a2a, { roughness: .9 }), dark = M(0x2c3d1e, { roughness: 1 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = .2 + (i % 3) * .12; const c = part(new THREE.TorusGeometry(.25 + (i % 2) * .1, .03, 4, 10, Math.PI), i % 2 ? green : dark, p.x + Math.sin(a) * r, y + .1, p.z + Math.cos(a) * r, Math.PI / 2 * (i % 2), a, 0); g.add(c); }
  g.add(loop3(p.x, p.z, 3.5, 0x6f8f3a, .55));
  return g;
}
function updateObjVis() {
  if (G) for (const m of G.models) { const g = objs[m.id]; if (g && m.alive && !(tool === 'eye' && look.id === m.id)) g.visible = !hiddenM(m); }
  const all = (G && G.obj || []).concat(G && G.props || []);
  for (const o of (G && G.props || []).filter(o => o.carried && !o.gone)) syncDrum(o);
  for (const o of (G && G.props || []).filter(o => o.kind === 'gold' && o.carrier != null && !o.gone)) { const c = G.models[o.carrier]; o.x = c.x; o.z = c.z; }
  for (const o of (G && G.obj || []).filter(o => o.carrier != null)) { const c = G.models[o.carrier]; o.x = c.x; o.z = c.z; }
  const sig = all.map(o => o.id + ':' + (o.gone ? 1 : 0) + (o.art && o.found ? `a${o.carrier}:${o.x.toFixed(2)}${o.z.toFixed(2)}` : '') + (o.kind === 'drum' || o.kind === 'nest' || o.kind === 'gold' || o.kind === 'greatEye' || o.kind === 'dwarfMirror' || o.kind === 'campfire' || o.kind === 'unholy' ? ':' + o.x.toFixed(2) + o.z.toFixed(2) + (o.carrier != null ? 'c' : '') : '')).join(',') + '|' + (G && G.scen) + '|' + (G && G.powers || []).filter(p => p.key === 'vines').map(p => p.x.toFixed(1) + p.z.toFixed(1)).join(',');
  if (sig !== objSig) { objSig = sig; while (objG.children.length) objG.remove(objG.children[0]); for (const o of all) { const m = objMesh(o); m.userData.o = o.id; objG.add(m); } for (const p of G.powers.filter(p => p.key === 'vines')) { const v = vineMesh(p); objG.add(v); } }
  for (const g of objG.children) {
    const o = all.find(q => q.id === g.userData.o);
    if (o) g.visible = !((G.props || []).includes(o) && propHidden(o));
    if (!o || !g.userData.ring) continue;
    const r = g.userData.ring.material, h = o.kind === 'obj' ? objHolder(o) : o.kind === 'mirror' || o.kind === 'dwarfMirror' || ['campfire', 'livestock', 'stash'].includes(o.kind) || o.kind === 'drum' || o.kind === 'nest' || o.kind === 'gold' || o.kind === 'unholy' ? o.owner : o.gone ? null : o.side;
    r.color.set(G.propSel === o.id ? 0xffffff : h ? SIDE[h].hex : 0xf3e3b5); r.opacity = o.gone ? 0 : G.propSel === o.id ? 1 : h ? .75 : .35;
  }
}
function place(m, x, z) { m.x = x; m.z = z; if (m.cmd != null) syncAboard(m); }
function inZone(side, x, z, r) {
  if (Math.abs(z) + r > HALF || Math.abs(x) + r > HALF) return false;
  return (G.camp ? inCamp(side, x, z, r) : scenOf().middle ? inMiddle(side, x, z, r) : edgeSg(side) * z - r >= HALF - zoneDepth() - 1e-6) && !tooFarBack(side, z, r) && !nearFoe(side, x, z, r);
}
function buildFigures() { for (const k in objs) { scene.remove(objs[k]); delete objs[k]; } hitMeshes.length = 0; for (const m of G.models) refigure(m); objSig = ''; updateObjVis(); }
function refigure(m) {
  if (objs[m.id]) { scene.remove(objs[m.id]); const i = hitMeshes.indexOf(objs[m.id].userData.hit); if (i >= 0) hitMeshes.splice(i, 1); }
  const g = buildFigure(m); g.position.set(m.x, baseY(m), m.z); g.rotation.y = m.rot; g.visible = !!m.alive && !hiddenM(m);
  objs[m.id] = g; scene.add(g); hitMeshes.push(g.userData.hit); setProne(m);
  if (m.ringOn) setGhost(m);
}
/* Swarm (Bat Swarm, Crebain): never Prone and never Trapped */
const isSwarm = m => kwHas(m, 'Swarm');
function setProne(m) { if (isSwarm(m)) m.prone = 0; const g = objs[m.id]; if (!g) return; const b = g.userData.body; b.rotation.x = m.prone ? -1.45 : 0; b.position.y = m.prone ? .25 : .13; b.position.z = m.prone ? -.35 * m.height / 1.3 : 0; }

/* ================= Blocking, line of sight ================= */
/* Invisible (the One Ring): models of either side may move through him, and he moves through anyone and ignores enemy Control Zones,
   as long as nobody ends on top of somebody else. Ringwraiths and Sauron (Will of Evil, One of Nine: seesRing) are not fooled. */
const unseen = (m, o) => !!(m.ringOn && !seesRing(o)) || kin(m, o);
let relent = null;   // Relentless Advance: { id, land } while a charge through friends is worked out (chargeSpot)
const relentFriend = (m, o) => o.side === m.side && o !== m && o.on == null && (flag(m, 'relentless') || []).some(k => kwHas(o, k));
const passes = (m, o) => unseen(m, o) || unseen(o, m) || !!(relent && relent.id === m.id && relentFriend(m, o));
/* through: models that m may pass through do not count (never for the spot where a move ends) */
function blockedAt(x, z, m, lowBlocks, ignore, through) {
  if (Math.abs(x) > HALF - m.r || Math.abs(z) > HALF - m.r) return 'board edge';
  const t = terrainBlock(x, z, m.r, lowBlocks); if (t) return t;
  if (!through && m.height) { const e = onEdge(m, x, z); if (e) return e; }
  if (G.obj) for (const o of G.obj) if (o.kind === 'supply' && !o.gone && Math.hypot(x - o.x, z - o.z) < o.r + m.r - .02) return 'supplies';
  if (G.props) for (const o of G.props) if (!o.gone && !o.carried && !FLATPROP.includes(o.kind) && Math.hypot(x - o.x, z - o.z) < o.r + m.r - .02) return propName(o);
  for (const o of G.models) if (o.alive && o !== m && o !== ignore && o.on == null && Math.abs(x - o.x) < o.r + m.r && Math.abs(z - o.z) < o.r + m.r && Math.hypot(x - o.x, z - o.z) < o.r + m.r - .02 && !hiddenM(o) && !(through && passes(m, o)) && !(relent && relent.land && relent.id === m.id && relentFriend(m, o))) return 'another model';
  return '';
}
const losRay = new THREE.Raycaster();
function eyeOf(m) { return new V(m.x, baseY(m) + (m.prone ? .3 : m.height * .88), m.z); }
function los(a, b) {
  const eye = eyeOf(a), hb = baseY(b), L = Math.hypot(b.x - a.x, b.z - a.z) || 1, px = -(b.z - a.z) / L, pz = (b.x - a.x) / L;
  const H = b.prone ? b.height * .4 : b.height, W = Math.min(b.r * .8, .45);
  const pts = [[0, .92], [0, .65], [0, .38], [W, .7], [-W, .7], [W * .5, .22], [-W * .5, .22]];
  const rays = [], pieces = new Map(); let vis = 0;
  const ignoreNear = [];
  for (const mesh of losMeshes) { if (!['low wall', 'rock', 'hedge', 'barricade'].includes(mesh.userData.label)) continue; const p = mesh.position; if (Math.hypot(p.x - a.x, p.z - a.z) < a.r + .55) ignoreNear.push(mesh.userData.pid); }
  for (const [o, y] of pts) {
    const tp = new V(b.x + px * o, hb + .13 + y * H, b.z + pz * o), dir = tp.clone().sub(eye), dist = dir.length(); dir.normalize();
    let block = null;
    for (let s = 1; s < 30; s++) { const q = eye.clone().addScaledVector(dir, dist * s / 30); if (q.y < heightAt(q.x, q.z) - .02) { const lg = q.y >= groundAt(q.x, q.z) - .02; block = { pid: lg ? 'ledge' : 'hill', label: lg ? 'ledge' : 'hill', d: Math.hypot(q.x - a.x, q.z - a.z) }; break; } }
    if (!block) { losRay.set(eye, dir); losRay.near = 0; losRay.far = dist - .05;
      for (const h of losRay.intersectObjects(losMeshes, false)) { if (ignoreNear.includes(h.object.userData.pid)) continue; block = { pid: h.object.userData.pid, label: h.object.userData.label, d: Math.hypot(h.point.x - a.x, h.point.z - a.z) }; break; } }
    // d: how far from the shooter the piece stands, so In The Way Tests can be taken closest first (Rules Manual p.22)
    if (block) { const prev = pieces.get(block.pid); if (!prev || block.d < prev.d) pieces.set(block.pid, block); } else vis++;
    rays.push({ from: eye, to: tp, ok: !block });
  }
  // Stalk Unseen: an Infantry model in an Elven cloak, partly hidden by terrain, cannot be seen beyond 6"
  const stalk = !!(b.gear && (b.gear.cloak || flag(b, 'stalk')) && !isCav(b) && vis > 0 && vis < pts.length && pieces.size && Math.hypot(b.x - a.x, b.z - a.z) - a.r - b.r > 6);
  // Silent Hunters (Mirkwood Hunting Spider): in woodland, or partly hidden by it, enemies more than 6" away cannot see it
  const silent = !!b.gear && !!flag(b, 'silentHunters') && a.side !== b.side && vis > 0 && edge(a, b) > 6 && (inWood(b.x, b.z) || [...pieces.values()].some(p => p.label === 'tree'));
  if (silent) { vis = 0; for (const r of rays) r.ok = false; }
  if (stalk) { vis = 0; for (const r of rays) r.ok = false; }
  return { vis, total: pts.length, pieces: [...pieces.values()], rays, stalk, silent };
}
/* Fighting at Night (Rules Manual p.137), in every battle with an army whose list says so (Cover of Darkness, Assault on Lothlórien) and in a scenario with `night`.
   Models see 12" far. Cave Dwellers see as by day (nightEyes: a Warg Marauder's Goblins, whose Warg is no Cave Dweller), and whoever stands within
   6" of a caster of Blinding Light or of a Dwarven Mirror is lit up and can be seen from further away. */
const NIGHT_SIGHT = 12;
const night = () => !!G && (!!scenOf().night || ['good', 'evil'].some(s => G.sides[s] && ((ARMY[G.sides[s].key] || {}).night || G.sides[s].night)));
const darkEyes = m => !!(flag(m, 'caveDweller') || flag(m, 'nightEyes'));
const litUp = m => G.powers.some(p => p.key === 'blinding' && G.models[p.caster].alive && edge(G.models[p.caster], m) <= 6 + 1e-6) || ['good', 'evil'].some(s => byDwarfMirror(m, s));
const tooDark = (a, b) => night() && a !== b && edge(a, b) > NIGHT_SIGHT + 1e-6 && !darkEyes(a) && !litUp(b);
/* every shot has +1 To Wound against a model in the dark, unless it hits a Cave Dweller (his Mount is none) */
const nightMod = (t, part) => night() && !litUp(t) && (part === 'mount' || !darkEyes(t)) ? 1 : 0;
const canSee = (a, b) => !tooDark(a, b) && clearView(a, b);
/* a clear line of sight, whatever the light: a Siege Engine may shoot into the dark */
const clearView = (a, b) => !(b.ringOn && a.side !== b.side && b.alive && !seesRing(a)) && (!!U(a).flags.masterOfBirds || los(a, b).vis > 0);   // Master of Birds (Radagast): Line of Sight to any point
/* Expert Rider (Rules Manual p.125): a model with it does not need Line of Sight to Charge */
const seesToCharge = (a, b) => canSee(a, b) || !!flag(a, 'expertRider') || !!flag(a, 'fellSight');   // Will of Evil: Ringwraiths ignore Invisible

/* ================= Path finding ================= */
const GS = .5, GN = BOARD / GS;
let gridCache = null, gridBase = null;
setMap('classic');   // the table shown behind the menus, until a game picks its own battlefield
/* Obstacles (Rules Manual p.31-34): a model steps over anything up to half its own height, takes a Jump Test for anything up to its
   height and a Climb Test for anything higher (Cavalry cannot climb). Low walls, hedges and barricades are crossed; ledges have a top. */
const obstacle = (m, h) => h > m.height / 2 + 1e-6;
const skipsTests = m => !!((flag(m, 'fly') && !m.prone) || flag(m, 'swift') || flag(m, 'spectralWalk') || gifted(m, 'sam'));   // Swift Movement ignores Obstacles, Spectral Walk always passes, Sam's Elven rope always counts as a 6
const inRect = (w, x, z, r = 0) => x > w[0] - r && x < w[2] + r && z > w[1] - r && z < w[3] + r;
const wallUnder = (m, x, z, r = 0) => LOWWALLS.find(w => obstacle(m, w[4]) && inRect(w, x, z, r)) || null;
/* a spot where a model cannot stand: astride an Obstacle or half over the edge of a ledge */
const onEdge = (m, x, z) => wallUnder(m, x, z, m.r) ? 'low wall' : LEDGES.length && ledgeEdge(x, z, m.r) ? 'the edge of the ledge' : '';
/* where a move ENDS: no model may stop with its base on a low wall, hedge, barricade or ledge edge, even one it steps over
   (the base is drawn on the ground, so it would sink into the wall). Models may still pass over them on the way. */
function endBlocked(m, x, z, ignore, through) {
  const b = blockedAt(x, z, m, 0, ignore, through); if (b) return b;
  if (!m.height || (flag(m, 'fly') && !m.prone)) return '';
  if (LOWWALLS.some(w => inRect(w, x, z, m.r))) return 'low wall';
  if (LEDGES.length && ledgeEdge(x, z, m.r)) return 'the edge of the ledge';
  return '';
}
/* the path in steps of 0.1", with the leg each step belongs to */
function samples(pts) {
  const out = [{ x: pts[0][0], z: pts[0][1], i: 1 }];
  for (let i = 1; i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .1)); for (let k = 1; k <= n; k++) out.push({ x: x0 + (x1 - x0) * k / n, z: z0 + (z1 - z0) * k / n, i }); }
  return out;
}
/* the Obstacles a path crosses, in order: { j: step, kind: 'jump' | 'climb', h, down } */
function crossings(m, pts, s) {
  if ((flag(m, 'fly') && !m.prone) || (!LEDGES.length && !LOWWALLS.some(w => obstacle(m, w[4])))) return [];
  s = s || samples(pts);
  const out = []; let w0 = wallUnder(m, s[0].x, s[0].z), l0 = levelAt(s[0].x, s[0].z);
  for (let j = 1; j < s.length; j++) {
    const w = wallUnder(m, s[j].x, s[j].z), l = levelAt(s[j].x, s[j].z);
    if (w && w !== w0) out.push({ j, kind: w[4] <= m.height + 1e-6 ? 'jump' : 'climb', h: w[4], what: w[5] || 'low wall' });
    const dh = Math.abs(l - l0);
    if (l > l0 ? obstacle(m, dh) : dh > m.height + 1e-6) out.push({ j, kind: dh <= m.height + 1e-6 ? 'jump' : 'climb', h: dh, down: l < l0, what: 'ledge' });
    w0 = w; l0 = l;
  }
  return out;
}
/* climbing counts the height as Difficult Terrain; Swift Movement and Spectral Walk only the height itself; a jump costs nothing extra */
const crossCost = (m, c) => flag(m, 'swift') ? c.h : c.kind === 'climb' ? c.h * (flag(m, 'spectralWalk') ? 1 : 2) : 0;
/* does the straight line from (x0, z0) to (x1, z1) cut through the rectangle? */
function cutsRect(w, x0, z0, x1, z1) {
  let a = 0, b = 1; const dx = x1 - x0, dz = z1 - z0;
  for (const [p, d, lo, hi] of [[x0, dx, w[0], w[2]], [z0, dz, w[1], w[3]]]) {
    if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return false; continue; }
    let t0 = (lo - p) / d, t1 = (hi - p) / d; if (t0 > t1) [t0, t1] = [t1, t0];
    a = Math.max(a, t0); b = Math.min(b, t1); if (a >= b) return false;
  }
  return true;
}
/* ---------- Defended positions (Rules Manual p.54-57) ----------
   A Barrier protects whoever stands against it when it is at least half the attacker's height and the defender can see over it;
   a ledge does the same for whoever stands at its edge, unless it is taller than the attacker (then he cannot be charged from below). */
const barrierFor = (m, h) => h >= m.height / 2 - 1e-6;
const atWall = (e, w) => { const dx = Math.max(w[0] - e.x, 0, e.x - w[2]), dz = Math.max(w[1] - e.z, 0, e.z - w[3]); const d = Math.hypot(dx, dz); return d > 0 && d <= e.r + .12; };
const canDefend = e => e.alive && !e.prone && e.on == null && !e.engine && !flag(e, 'warBeast') && !flag(e, 'chariot');
const defendsWall = (e, w, m) => canDefend(e) && barrierFor(m, w[4]) && e.height * .88 > w[4] && atWall(e, w);
function defendsLedge(e, m) {   // the ledge on whose edge e stands above m, or null
  if (!LEDGES.length || !canDefend(e)) return null;
  const l = ledgeAt(e.x, e.z); if (!l || !barrierFor(m, l[4]) || l[4] > m.height + 1e-6) return null;
  return Math.min(e.x - l[0], l[2] - e.x, e.z - l[1], l[3] - e.z) <= e.r + .12 ? l : null;
}
/* the enemies whose Control Zone reaches over a Barrier against m: he cannot cross it there */
let holdCache = null;
function holders(m) {
  const key = m.id + '|' + G.ver; if (holdCache && holdCache.key === key) return holdCache.v;
  const v = [];
  if (LOWWALLS.length || LEDGES.length) for (const e of alive(other(m.side))) {
    if (!hasCZ(e) || unseen(m, e)) continue;
    for (const w of LOWWALLS) if (defendsWall(e, w, m)) v.push({ e, w });
    const l = defendsLedge(e, m); if (l) v.push({ e, l });
  }
  holdCache = { key, v }; return v;
}
/* may m's centre not pass here because the Barrier under it is defended? up: he is climbing onto a ledge at this step */
const heldAt = (m, x, z, up) => { for (const o of holders(m)) if ((o.w ? inRect(o.w, x, z) : up && o.l === up) && Math.hypot(x - o.e.x, z - o.e.z) - o.e.r - m.r < 1) return o.e; return null; };
/* a Control Zone stops at impassable terrain and at Obstacles, except where its owner defends them */
function czStops(e, x, z, m) {
  for (const w of WALLS) if (cutsRect(w, e.x, e.z, x, z)) return true;
  for (const w of LOWWALLS) if (obstacle(m, w[4]) && cutsRect(w, e.x, e.z, x, z) && !defendsWall(e, w, m)) return true;
  if (LEDGES.length && obstacle(m, Math.abs(levelAt(e.x, e.z) - levelAt(x, z)))) return !(levelAt(e.x, e.z) > levelAt(x, z) && defendsLedge(e, m));
  return false;
}
/* a Doorway: only one model may charge a defender from each side of it. Returns the Doorway e holds against m, or null */
const doorAxis = D => D[2] - D[0] > D[3] - D[1] ? 'x' : 'z';
function doorOf(e, m) {
  if (!DOORS.length || !canDefend(e)) return null;
  for (const D of DOORS) {
    const ax = doorAxis(D), lo = ax === 'x' ? D[0] : D[1], hi = ax === 'x' ? D[2] : D[3], p = ax === 'x' ? e.x : e.z;
    if (!inRect(D, e.x, e.z, .3) || p < lo || p > hi) continue;
    if (4 * e.r <= hi - lo) continue;                                        // two such models fit side by side: too big to defend
    if (Math.max(p - e.r - lo, hi - p - e.r) >= 2 * m.r) continue;           // m could squeeze past without touching him
    return D;
  }
  return null;
}
const doorSide = (D, x, z) => Math.sign(doorAxis(D) === 'x' ? z - (D[1] + D[3]) / 2 : x - (D[0] + D[2]) / 2) || 1;
const doorTaken = (D, e, x, z) => !!(G.links && G.links.some(L => L.door && L.d === e.id && linkOn(L) && doorSide(D, L.ax, L.az) === doorSide(D, x, z)));
/* where m stands to charge e over a Barrier or up at a ledge: against the far side of it, as close to him as possible */
function overSpot(m, e) {
  if (!LOWWALLS.length && !LEDGES.length) return null;
  if ((G.links || []).some(L => !L.door && L.d === e.id && linkOn(L))) return null;   // only a single model may charge over it
  const budget = moveBudget(m) - (drumBonus(m) ? 3 : 0), gap = .01, spots = [];
  const sides = (w, out) => {   // the point on the other side of the wall, or below the edge he stands on
    if (e.x > w[0] - .2 && e.x < w[2] + .2) spots.push(...[[w[1], -1], [w[3], 1]].filter(([z, sg]) => out ? Math.abs(e.z - z) <= e.r + .12 : Math.sign((w[1] + w[3]) / 2 - e.z) === sg).map(([z, sg]) => ({ z: z + sg * (m.r + gap), x: e.x, ax: 'x', lo: w[0], hi: w[2] })));
    if (e.z > w[1] - .2 && e.z < w[3] + .2) spots.push(...[[w[0], -1], [w[2], 1]].filter(([x, sg]) => out ? Math.abs(e.x - x) <= e.r + .12 : Math.sign((w[0] + w[2]) / 2 - e.x) === sg).map(([x, sg]) => ({ x: x + sg * (m.r + gap), z: e.z, ax: 'z', lo: w[1], hi: w[3] })));
  };
  for (const w of LOWWALLS) if (defendsWall(e, w, m)) sides(w, false);
  const l = defendsLedge(e, m); if (l && !sameLevel(m, e)) sides(l, true);
  let best = null;
  for (const s of spots) for (let k = 0; k <= 12; k++) {
    const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .15, x = s.x + (s.ax === 'x' ? off : 0), z = s.z + (s.ax === 'z' ? off : 0), p0 = s.ax === 'x' ? x : z;
    if (p0 < s.lo - .2 || p0 > s.hi + .2 || Math.hypot(x - m.x, z - m.z) > budget + 1e-6 || blockedAt(x, z, m, 0) || endTether(m, x, z)) continue;
    if (alive(e.side).some(o => o !== e && o.on == null && Math.hypot(x - o.x, z - o.z) - o.r - m.r <= .06 && Math.abs(levelAt(x, z) - levelAt(o.x, o.z)) < .3)) continue;
    const p = Math.hypot(x - m.x, z - m.z) < .02 ? { pts: [[m.x, m.z], [x, z]], cost: 0 } : findPath(m, x, z, 'charge', e); if (p.err || p.cost > budget + 1e-6) continue;
    if (!best || p.cost < best.cost) best = { x, z, cost: p.cost, pts: p.pts, also: [], over: 1 };
    break;
  }
  return best;
}
/* Cavalry that the ground does not slow: Fimbul (Hunt Master) anywhere, and in Azog's Hunters rider and Mount alike in woods and rocks (Relentless Hunters) */
const atHome = (m, a) => !!flag(m, 'huntMaster') || armyOf(m) === 'AH' && (a.kind === 'wood' || a.kind === 'rubble');
/* did it Charge within Difficult Terrain? (no Extra Attack, no lance) A War goat is at home among the rocks: rubble does not count for it */
const roughCharge = m => { const a = areaAt(m.x, m.z); return !!a && !(isCav(m) && atHome(m, a)) && !(a.kind === 'rubble' && isCav(m) && (MOUNTS[m.mount.key].flags || {}).mountain); };
function costMul(m, x, z) {
  const vine = G && G.powers.some(p => p.key === 'vines' && G.models[p.caster].side !== m.side && Math.hypot(x - p.x, z - p.z) <= 3.5 + m.r);
  if (flag(m, 'fly') || flag(m, 'spectralWalk')) return 1;   // Spectral Walk: never slowed by Difficult Terrain
  // Difficult Terrain (Rules Manual p.10): the penalty applies so long as any part of the base is in it, so the centre and
  // the edge of the base are all looked at; a Woodland Creature counts woods as open ground, not other terrain
  const pts = [[x, z], [x + m.r, z], [x - m.r, z], [x, z + m.r], [x, z - m.r]];
  const found = pts.map(([px, pz]) => areaAt(px, pz)).filter(Boolean);
  const area = found.find(a => a.kind !== 'wood') || found[0];
  if (!area) return vine ? (isCav(m) ? 4 : 2) : 1;
  if (isCav(m) && atHome(m, area)) return vine && !flag(m, 'huntMaster') ? 4 : 1;
  if (flag(m, 'swift') && area.kind !== 'water') return 1;   // Swift Movement: not slowed, except by water features
  // Woodland Creatures move through woods as open ground, but not through marsh, water or rubble
  if (area.kind === 'wood' && (isCav(m) ? MOUNTS[m.mount.key].woodland : flag(m, 'woodland'))) return vine ? 2 : 1;
  // Mountain Dwellers move through rocky Difficult Terrain (the rubble) as open ground; the rule does not help the Mount, unless it has it itself (War goat)
  if (area.kind === 'rubble' && (isCav(m) ? (MOUNTS[m.mount.key].flags || {}).mountain : mountainDweller(m))) return vine ? 2 : 1;
  if (isCav(m)) return MOUNTS[m.mount.key].mearas ? 2 : 4; return 2;
}
/* The half-inch grid a route is searched on. A cell is worked out when the search first asks for it, and what blocks it apart from the
   Control Zones (terrain, models, Barriers) is kept for the next target of the same model: the NPC looks at every enemy in reach in turn. */
function buildGrid(m, mode, target) {
  let sig = G.ver; for (const o of G.models) sig = Math.imul(sig, 31) + (o.alive ? o.x * 1009 + o.z * 9176 + o.id : 7) | 0;   // a model that moved without a new G.ver
  const bkey = [m.id, m.r, G.ver, sig, relent ? 'r' + (relent.land || 0) : ''].join('.'), key = bkey + mode + (target ? target.id : '');
  if (gridCache && gridCache.key === key) return gridCache;
  if (!gridBase || gridBase.key !== bkey) gridBase = { key: bkey, blk: new Uint8Array(GN * GN) };
  const base = gridBase.blk, blk = new Uint8Array(GN * GN), en = alive(other(m.side)).filter(e => e !== m);   // 0: not looked at yet, 1: free, 2: blocked
  const czs = mode === 'move' || target ? en.filter(e => hasCZ(e) && !unseen(m, e)) : [], startIn = czs.filter(e => edge(m, e) < 1 && !czStops(e, m.x, m.z, m));   // Control Zones do not change while the grid is used
  const at = i => {
    if (blk[i]) return blk[i] === 2;
    const x = -HALF + (Math.floor(i / GN) + .5) * GS, z = -HALF + (i % GN + .5) * GS;
    if (!base[i]) base[i] = blockedAt(x, z, m, 0, null, 1) || heldAt(m, x, z, ledgeAt(x, z)) ? 2 : 1;
    let b = base[i] === 2;
    // a charge that is inside its target's Control Zone may ignore the other enemies' zones (p.27-28, Examples 6-9)
    const inTarget = !!target && Math.hypot(x - target.x, z - target.z) - target.r - m.r < 1 - 1e-3;
    if (!b && !inTarget) for (const e of czs) {
      if (e === target) continue;
      const ed = Math.hypot(x - e.x, z - e.z) - e.r - m.r;
      if (ed < 1 && !czStops(e, x, z, m) && (!startIn.includes(e) || ed < edge(m, e) - .05)) { b = true; break; }
    }
    blk[i] = b ? 2 : 1;
    return b;
  };
  return (gridCache = { key, at, dead: null });
}
function segClear(m, x0, z0, x1, z1, mode, target) {
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / .1));
  // only enemies whose Control Zone this segment can reach
  const en = alive(other(m.side)).filter(e => Math.min(Math.hypot(x0 - e.x, z0 - e.z), Math.hypot(x1 - e.x, z1 - e.z)) <= d + e.r + m.r + 1.1 && !unseen(m, e));
  const startIn = en.filter(e => edge(m, e) < 1 && hasCZ(e) && !czStops(e, m.x, m.z, m));
  let lv = levelAt(x0, z0), rim = LEDGES.length && ledgeEdge(x0, z0, m.r) ? -1 : null, inT = false;
  // a charge that Jumps, Leaps or Climbs is forced over the terrain: where it lands is handled by landedFoe (the Jump landing rule)
  // the zones that count here, worked out once: hasCZ is slow, and this runs at every step of the path
  const czs = mode === 'move' || (mode === 'charge' && target) ? en.filter(e => hasCZ(e)) : [];
  let forced = null, skipCZ = false;   // forced: a Jump or Climb in this segment, worked out only when a zone is in the way (cheap, so asked late)
  const isForced = () => forced == null ? (forced = crossings(m, [[x0, z0], [x1, z1]]).length > 0) : forced;
  for (let i = 1; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n;
    const r = blockedAt(x, z, m, 0, target, 1); if (r) return r;
    let up = null;
    if (LEDGES.length) {
      const l = levelAt(x, z), on = ledgeEdge(x, z, m.r);
      if (l !== lv && isCav(m) && Math.abs(l - lv) > m.height) return 'too high for a mount';
      if (l > lv) up = ledgeAt(x, z);
      if (on && rim == null) rim = lv; else if (!on && rim != null) { if (rim === l) return 'the ledge'; rim = null; }   // over the edge, never along it
      lv = l;
    }
    const held = heldAt(m, x, z, up); if (held) return `${nm(held)} defends the ${up ? 'ledge' : 'barrier'}`;
    // a charge: the first Control Zone it enters must be its target's; once inside that, it may ignore the others (p.27-28)
    if (mode === 'charge' && target && !inT && Math.hypot(x - target.x, z - target.z) - target.r - m.r < 1 - 1e-3) inT = true;
    if (mode === 'move' || (mode === 'charge' && target && !inT && !skipCZ)) for (const e of czs) {
      if (e === target) continue;
      const ed = Math.hypot(x - e.x, z - e.z) - e.r - m.r;
      if (ed < 1 - 1e-3 && !czStops(e, x, z, m)) { if (mode === 'charge' && isForced()) { skipCZ = true; break; } if (!startIn.includes(e)) return 'Control Zone of ' + nm(e); if (ed < edge(m, e) - .05) return 'closer to ' + nm(e); }
    }
  }
  return '';
}
function pathCost(m, pts) {
  let c = 0;
  for (let i = 1; i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / .1));
    for (let k = 0; k < n; k++) { const t = (k + .5) / n; c += d / n * costMul(m, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t); } }
  for (const k of crossings(m, pts)) c += crossCost(m, k);
  return c;
}
function findPath(m, tx, tz, mode, target) {
  const end = endBlocked(m, tx, tz, target); if (end) return { err: end };
  // whoever ignores Control Zones may still not end in base contact without charging
  if (mode === 'move' && (m.ringOn || m.traitor) && alive(other(m.side)).some(e => e.on == null && !e.engine && !touching(m, e) && Math.hypot(tx - e.x, tz - e.z) - e.r - m.r <= .06)) return { err: 'in base contact: charge instead' };
  if (flag(m, 'fly') && !m.prone) {
    if (inWood(tx, tz)) return { err: 'cannot land in the woods' };
    if (mode === 'move' && alive(other(m.side)).some(e => hasCZ(e) && !unseen(m, e) && Math.hypot(tx - e.x, tz - e.z) - e.r - m.r < 1)) return { err: 'lands in a Control Zone: charge instead' };
    return { pts: [[m.x, m.z], [tx, tz]], cost: Math.hypot(tx - m.x, tz - m.z) };
  }
  if (!segClear(m, m.x, m.z, tx, tz, mode, target)) { const pts = [[m.x, m.z], [tx, tz]]; return { pts, cost: pathCost(m, pts) }; }
  const grid = buildGrid(m, mode, mode === 'charge' ? target : null);
  const ci = (x, z) => [Math.max(0, Math.min(GN - 1, Math.floor((x + HALF) / GS))), Math.max(0, Math.min(GN - 1, Math.floor((z + HALF) / GS)))];
  const [sx, sz] = ci(m.x, m.z), [ex, ez] = ci(tx, tz);
  // an earlier search from here with this grid ran dry: a cell next to nothing it reached has no route either
  if (grid.dead) { let hope = false; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const nx = ex + dx, nz = ez + dz; if (nx >= 0 && nz >= 0 && nx < GN && nz < GN && grid.dead[nx * GN + nz]) hope = true; } if (!hope) return { err: 'no route' }; }
  const gscore = new Float32Array(GN * GN).fill(Infinity), from = new Int32Array(GN * GN).fill(-1), closed = new Uint8Array(GN * GN);
  const hf = [], hi = [];
  const push = (f, i) => { let k = hf.length; hf.push(f); hi.push(i); while (k) { const pa = (k - 1) >> 1; if (hf[pa] <= hf[k]) break; [hf[pa], hf[k]] = [hf[k], hf[pa]]; [hi[pa], hi[k]] = [hi[k], hi[pa]]; k = pa; } };
  const pop = () => { const r = hi[0], lf = hf.pop(), li = hi.pop(); if (hf.length) { hf[0] = lf; hi[0] = li; let k = 0; for (;;) { const a = 2 * k + 1, b = a + 1; let m2 = k; if (a < hf.length && hf[a] < hf[m2]) m2 = a; if (b < hf.length && hf[b] < hf[m2]) m2 = b; if (m2 === k) break; [hf[m2], hf[k]] = [hf[k], hf[m2]]; [hi[m2], hi[k]] = [hi[k], hi[m2]]; k = m2; } } return r; };
  push(0, sx * GN + sz); gscore[sx * GN + sz] = 0;
  const h = i => Math.hypot(Math.floor(i / GN) - ex, i % GN - ez) * GS;
  const lim = S(m).mv * 2.5 + 6;
  let found = -1;
  while (hf.length) {
    const cur = pop();
    if (closed[cur]) continue; closed[cur] = 1;
    if (cur === ex * GN + ez) { found = cur; break; }
    const cx = Math.floor(cur / GN), cz = cur % GN;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      if (!dx && !dz) continue;
      const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= GN || nz >= GN) continue;
      const ni = nx * GN + nz; if (closed[ni] || (ni !== ex * GN + ez && grid.at(ni))) continue;
      const wx = -HALF + (nx + .5) * GS, wz = -HALF + (nz + .5) * GS;
      let g2 = gscore[cur] + Math.hypot(dx, dz) * GS * costMul(m, wx, wz);
      if (LEDGES.length) {   // climbing costs its height; hugging the rim is to be avoided
        const dh = Math.abs(levelAt(wx, wz) - levelAt(-HALF + (cx + .5) * GS, -HALF + (cz + .5) * GS));
        if (dh > m.height + 1e-6) { if (isCav(m)) continue; g2 += crossCost(m, { kind: 'climb', h: dh }); }
        if (ledgeEdge(wx, wz, m.r)) g2 += .6;
      }
      if (g2 > lim) continue;
      if (g2 < gscore[ni]) { gscore[ni] = g2; from[ni] = cur; push(g2 + h(ni), ni); }
    }
  }
  if (found < 0) { grid.dead = closed; return { err: 'no route' }; }
  const cells = []; for (let c = found; c >= 0; c = from[c]) cells.push(c); cells.reverse();
  const pts = [[m.x, m.z], ...cells.slice(1, -1).map(c => [-HALF + (Math.floor(c / GN) + .5) * GS, -HALF + (c % GN + .5) * GS]), [tx, tz]];
  const out = [pts[0]]; let i = 0;
  while (i < pts.length - 1) { let j = pts.length - 1; for (; j > i + 1; j--) if (!segClear(m, pts[i][0], pts[i][1], pts[j][0], pts[j][1], mode, target)) break; out.push(pts[j]); i = j; }
  for (let k = 1; k < out.length; k++) if (segClear(m, out[k - 1][0], out[k - 1][1], out[k][0], out[k][1], mode, target)) return { err: 'no clear route' };
  return { pts: out, cost: pathCost(m, out) };
}

