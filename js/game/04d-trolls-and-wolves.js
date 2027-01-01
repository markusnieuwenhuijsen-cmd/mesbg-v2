/* War Table – rules engine, part 4d: The Three Trolls (the Campfire, A Troll's Hoard, Keep 'em for Later and the Trolls' other ways to end a Combat)
   and the Wolf Pack of Angmar (Feral Charge, Protect the Alpha, Howl of the Wolf Pack). The parts share their names and load in the order of index.html. */
/* ================= The Three Trolls ================= */
/* does this side have that upgrade of A Troll's Hoard? They are bought on Bill and count for all three, also after he is slain */
const hoardHas = (side, k) => { const sd = G && G.sides && G.sides[side]; return !!(sd && sd.key === 'TT' && sd.hoard && sd.hoard.includes(k)); };
const trollHas = (m, k) => !!U(m).flags.campTroll && armyOf(m) === 'TT' && hoardHas(m.side, k);
/* ---------- the Campfire (80 mm), the Livestock and the Stash Markers (25 mm) ---------- */
const FIRER = 1.6, MARKR = .5, STOCK = 4;
const campfires = side => liveProps().filter(o => o.kind === 'campfire' && (!side || o.owner === side));
const fireEdge = (m, o) => Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r;
/* the Campfire this Troll gains its benefits from: within 6", or 18" with Nothing like a warm fire */
const fireFor = m => !G || !G.props || !kwHas(m, 'Troll') || armyOf(m) !== 'TT' ? null : campfires(m.side).find(o => fireEdge(m, o) <= (hoardHas(m.side, 'warmfire') ? 18 : 6) + 1e-6) || null;
/* as a banner it also needs Line of Sight (Rules Manual p.80); a fire can be seen in the dark */
const fireBanner = m => { const o = fireFor(m); return !!o && clearView(m, { x: o.x, z: o.z, r: o.r, height: 1.2 }); };
/* Nothing like a warm fire: with no enemy touching it, the Campfire counts as a banner for Victory Points */
const fireVP = side => hoardHas(side, 'warmfire') ? campfires(side).filter(o => !alive(other(side)).some(m => m.on == null && touchProp(m, o))).length : 0;
/* the marker that is to be set down next once both sides have deployed; fireUp and stockUp count them, also those that are gone later */
function markerDue() {
  for (const side of ['good', 'evil']) {
    const sd = G.sides[side]; if (sd.key !== 'TT') continue;
    if (!sd.fireUp) return { side, kind: 'campfire' };
    if (hoardHas(side, 'livestock') && (sd.stockUp || 0) < STOCK) return { side, kind: 'livestock' };
  }
  return null;
}
/* why it cannot stand there; '' when it can */
function markerWhy(kind, side, x, z) {
  const objs0 = objLive().filter(o => o.kind === 'obj' || o.kind === 'supply');
  if (kind === 'campfire') return mirrorWhy(side, x, z, FIRER) || (objs0.some(o => Math.hypot(o.x - x, o.z - z) < o.r + FIRER + .02) ? 'an objective is there' : '');
  const gap = o => Math.hypot(o.x - x, o.z - z) - o.r - MARKR;
  if (Math.max(Math.abs(x), Math.abs(z)) + MARKR > HALF - 6 + 1e-6) return 'less than 6″ from a table edge';
  if (alive(other(side)).some(m => m.on == null && !hiddenM(m) && gap(m) < 3 - 1e-6)) return 'less than 3″ from an enemy';
  if (objs0.some(o => gap(o) < 3 - 1e-6)) return 'less than 3″ from an objective';
  if (liveProps().some(o => o.kind === 'livestock' && gap(o) < 6 - 1e-6)) return 'less than 6″ from other Livestock';
  if (terrainBlock(x, z, MARKR)) return 'in the way of the terrain';
  if (alive().some(m => m.on == null && !hiddenM(m) && gap(m) < .02) || liveProps().some(o => gap(o) < .02)) return 'something else stands there';
  return '';
}
function setMarker(kind, side, x, z) {
  const sd = G.sides[side], e = side === 'evil' ? 20 : 0, n = sd.stockUp || 0; G.props = G.props || [];
  if (kind === 'campfire') { sd.fireUp = 1; G.props.push({ id: 800 + e, kind, owner: side, x, z, r: FIRER }); log('The Trolls light their Campfire.', side); }
  else { sd.stockUp = n + 1; G.props.push({ id: 801 + e + n, kind, owner: side, x, z, r: MARKR }); log(`Tasty Livestock: marker ${n + 1} of ${STOCK} is set down.`, side); }
  G.ver++;
}
/* the NPC lights its fire where the Trolls will fight: ahead of their line, towards the nearest objective. The Livestock goes round the same place */
function aiMarkerSpot(kind, side) {
  const ms = alive(side).filter(m => U(m).flags.campTroll), sg = edgeSg(side), on = ms.length && ms.every(m => !hiddenM(m) && Math.abs(m.x) < HALF);
  let wx = on ? ms.reduce((s, m) => s + m.x, 0) / ms.length : 0, wz = on ? sg * Math.min(...ms.map(m => sg * m.z)) : sg * (HALF - 6);
  const os = objLive().filter(o => o.kind === 'obj'), near = os.slice().sort((a, b) => Math.hypot(a.x - wx, a.z - wz) - Math.hypot(b.x - wx, b.z - wz))[0], far = hoardHas(side, 'warmfire') ? 10 : 8;
  const L = near ? Math.hypot(near.x - wx, near.z - wz) || 1 : 1, k = near ? Math.min(far, L) : 0;
  if (near) { wx += (near.x - wx) / L * k; wz += (near.z - wz) / L * k; } else wz -= sg * far;
  let best = null, bd = 1e9;
  for (let x = -HALF + 1.6; x <= HALF - 1.6; x += .8) for (let z = -HALF + 1.6; z <= HALF - 1.6; z += .8) { const d = Math.hypot(x - wx, z - wz); if (d < bd && !markerWhy(kind, side, x, z)) { bd = d; best = [x, z]; } }
  return best;
}
/* the markers nobody was asked about. all: also those of a player (a battle without the guided deployment) */
function autoMarkers(all = true) {
  for (let d = markerDue(); d && (all || isAI(d.side)); d = markerDue()) { const sp = aiMarkerSpot(d.kind, d.side); if (sp) setMarker(d.kind, d.side, sp[0], sp[1]); else leaveMarkers(d); }
}
const leaveMarkers = d => { if (d.kind === 'campfire') G.sides[d.side].fireUp = 1; else G.sides[d.side].stockUp = STOCK; };
function depPlaceMarker(side, x, z) {
  const D = G.dep; if (!D || D.stage !== 'markers' || side !== D.who) return false;
  const why = markerWhy(D.mk, side, x, z); if (why) { flash(`${D.mk === 'campfire' ? 'The Campfire' : 'Livestock'} cannot go there: ${why}.`); return false; }
  setMarker(D.mk, side, x, z); nextMarker();
  return true;
}
/* "may place four": the player may keep the rest of the Livestock off the table */
function depSkipMarkers() { const D = G.dep; if (D.mk === 'campfire') return flash('Click the table to light the Campfire.'); leaveMarkers({ kind: D.mk, side: D.who }); nextMarker(); }
function nextMarker() {
  const D = G.dep; let d = markerDue();
  while (d && !aiMarkerSpot(d.kind, d.side)) { leaveMarkers(d); d = markerDue(); }   // no room left on the table
  if (!d) return depFinish();
  D.stage = 'markers'; D.who = d.side; D.mk = d.kind; G.ver++; refresh();
}
const markerHint = D => D.mk === 'campfire' ? `The Campfire: ${SIDE[D.who].naam} lights it. Click any spot outside the enemy deployment zone. Trolls within ${hoardHas(D.who, 'warmfire') ? 18 : 6}″ treat it as a banner.`
  : `Tasty Livestock: ${SIDE[D.who].naam} sets down marker ${(G.sides[D.who].stockUp || 0) + 1} of ${STOCK}. Not within 3″ of an enemy or an objective, nor within 6″ of a table edge or other Livestock.`;
/* Cover of Darkness: whether the battle is fought at night is chosen before anything else. The NPC wants it: its Trolls see in the dark */
async function chooseNight() {
  for (const side of ['good', 'evil']) {
    const sd = G.sides[side]; if (!hoardHas(side, 'dark') || sd.night != null) continue;
    sd.night = 0;
    const yes = isAI(side) || (await ask(`<h3>Cover of Darkness</h3><p>Shall this battle be fought at night? Models then see 12″ far, and shots have +1 To Wound against models in the dark. Your Trolls are Cave Dwellers: they see as by day, and shots at them do not gain the bonus.</p><div class="btnrow"><button class="seal" data-v="y">At night</button><button data-v="n">By day</button></div>`, side)).v === 'y';
    if (yes) { sd.night = 1; log('Cover of Darkness: the battle is fought at night.', side); }
    G.ver++;
  }
}
/* ---------- Tasty Livestock: in his Activation a Troll within 3" eats it and regains a Wound ---------- */
const livestockFor = m => trollHas(m, 'livestock') && m.alive && m.w < m.wMax ? liveProps().filter(o => o.kind === 'livestock' && o.owner === m.side && fireEdge(m, o) <= 3 + 1e-6).sort((a, b) => fireEdge(m, a) - fireEdge(m, b)) : [];
const canEat = m => livestockFor(m).length > 0 && inActivation(m);
async function eatLivestock(m) {
  if (!canEat(m) || !m.st.act && !await beginActivation(m)) return false;
  const o = livestockFor(m)[0]; if (!o) return false;
  o.gone = 1; m.w++; undo.length = 0; G.ver++; log(`Tasty Livestock: ${nm(m)} helps himself and regains a Wound.`, m.side); refresh(); return true;
}
/* ---------- That's Mine That Is!: a Stash Marker at the start of his Activation, one for each Troll at a time ---------- */
const canStash = m => trollHas(m, 'mine') && m.alive && !m.st.moved && !m.st.charged && !m.paralysed && inActivation(m) && !liveProps().some(o => o.kind === 'stash' && o.by === m.id);
/* where it goes: in base contact with him, and in range of an objective if that can be */
function stashSpot(m) {
  const os = objLive().filter(o => o.kind === 'obj'); let best = null, bv = 1e9;
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * Math.PI * 2, x = m.x + Math.sin(a) * (m.r + MARKR), z = m.z + Math.cos(a) * (m.r + MARKR);
    if (Math.max(Math.abs(x), Math.abs(z)) + MARKR > HALF || terrainBlock(x, z, MARKR) || alive().some(o => o !== m && o.on == null && !hiddenM(o) && Math.hypot(o.x - x, o.z - z) < o.r + MARKR) || liveProps().some(o => Math.hypot(o.x - x, o.z - z) < o.r + MARKR)) continue;
    const v = os.length ? Math.min(...os.map(o => Math.hypot(o.x - x, o.z - z) - o.r - MARKR)) : 0; if (v < bv - 1e-9) { bv = v; best = { x, z, d: v }; }
  }
  return best;
}
async function setStash(m) {
  if (!canStash(m)) return false;
  const sp = stashSpot(m); if (!sp) { flash('There is no room for a Stash Marker beside him.'); return false; }
  if (!m.st.act && !await beginActivation(m)) return false;
  G.props = G.props || []; G.props.push({ id: 850 + m.id + 1000 * G.turn, kind: 'stash', owner: m.side, by: m.id, x: sp.x, z: sp.z, r: MARKR });
  undo.length = 0; G.ver++; log(`That’s Mine That Is!: ${nm(m)} puts down a Stash Marker.`, m.side); refresh(); return true;
}
/* each Stash Marker in range of an objective counts as one friendly Warrior there */
const stashNear = (o, side, dist) => liveProps().filter(s => s.kind === 'stash' && s.owner === side && Math.hypot(s.x - o.x, s.z - o.z) - s.r - o.r <= dist + 1e-6).length;
/* End Phase: an enemy that touches it and did nothing but move takes it away */
function removeStashes() {
  const ids = fightingIds();
  for (const o of liveProps().filter(o => o.kind === 'stash')) {
    const who = alive(other(o.owner)).find(m => !m.engine && m.on == null && touchProp(m, o) && canBurn(m, ids)); if (!who) continue;
    o.gone = 1; G.ver++; log(`${nm(who)} takes away a Stash Marker.`, who.side);
  }
}
/* the NPC puts its Stash down where it counts for an objective, before the Troll Moves on */
async function npcStash(m) { if (!isAI(m.side) || !canStash(m)) return; const sp = stashSpot(m); if (sp && objLive().some(o => o.kind === 'obj') && sp.d <= objRange() + 1e-6) await setStash(m); }
async function npcEat(m) { while (isAI(m.side) && canEat(m)) if (!await eatLivestock(m)) break; }
/* ---------- the Combat ---------- */
/* Savvy Fighters: when an enemy Engaged in Combat with a Troll declares a Heroic Strike, the Troll declares one for free on a 4+ */
async function savvyFighters(dec) {
  for (const t of alive().filter(m => trollHas(m, 'savvy') && !m.fx.transfix && !m.st.knocked)) {
    const f = G.fights.find(f => !f.done && f[t.side].includes(t.id)); if (!f) continue;
    for (const id of f[other(t.side)]) {
      if (dec[t.id] || t.fx.hstrikeDue) break;
      const e = G.models[id]; if (dec[id] !== 'Heroic Strike' || !e.alive || !touching(e, t)) continue;
      await rollGate(null, t.side, 'Savvy Fighters', { text: `${nm(t)} answers the Heroic Strike of ${nm(e)}`, need: 4 });
      const r = d6(), ok = r >= 4; tray('Savvy Fighters', [{ label: `Savvy Fighters: ${nm(t)} (4+)`, side: t.side, dice: [r], ok, res: ok ? 'a free Heroic Strike' : 'nothing' }]);
      if (ok) { t.fx.hstrikeDue = 1; t.st.fightHeroic = 1; log(`Savvy Fighters: ${nm(t)} declares a Heroic Strike for free.`, t.side); }
    }
  }
}
/* Lingering Cold (Tom): at the start of his Combat a Will Point halves the Fight Value of one enemy he is Engaged with, until the end of the turn */
async function lingeringCold(f) {
  for (const t of f.good.concat(f.evil).map(i => G.models[i]).filter(m => m.alive && flag(m, 'lingeringCold') && !m.fx.transfix && !m.paralysed && will(m) > 0 && !corrupted(m))) {
    const pool = f[other(t.side)].map(i => G.models[i]).filter(o => o.alive && touching(o, t) && !isCold(o)); if (!pool.length) continue;
    let o = null;
    if (isAI(t.side)) o = window.AI && AI.lingeringCold ? AI.lingeringCold(t, pool, f) : null;
    else o = G.models[+(await ask(`<h3>Lingering Cold</h3><p>Shall ${esc(nm(t))} spend a Will Point (${will(t)} left) to halve the Fight Value of one enemy until the end of the turn?</p><div class="btnrow col">${whoBtns(pool, e => `Fight ${S(e).f}`)}<button class="seal" data-v="-1">No</button></div>`, t.side)).v] || null;
    if (!o || !pool.includes(o)) continue;
    spendWill(t, 1); o.fx.coldT = G.turn; G.ver++; log(`Lingering Cold: ${nm(t)} spends a Will Point; the Fight Value of ${nm(o)} is halved.`, t.side);
  }
}
const isCold = m => !!(m.fx && m.fx.coldT && m.fx.coldT === G.turn);
/* Keep 'em for Later and Mince 'em Fine: what a Troll may do instead of his Strikes. bag: enemies on a 25 mm base; pot: everybody in the Combat */
async function trollMeal(w, bag, pot, trapped) {
  const mince = flag(w, 'mince') ? pot : []; if (!bag.length && !mince.length) return null;
  if (isAI(w.side)) return window.AI && AI.trollMeal ? AI.trollMeal(w, bag, mince, pot, trapped) : null;
  const q = await ask(`<h3>${esc(nm(w))} wins</h3><p>He may make his ${S(w).a} Strikes, or do this instead.</p>${bag.length ? '<p class="muted"><b>Keep ’em for Later</b>: one enemy on a 25 mm base goes into a bag. It is Paralysed, and if it still is when the battle ends, it counts as slain.</p>' : ''}${mince.length ? '<p class="muted"><b>Mince ’em Fine</b>: Bill and one enemy each roll a D6 and add their Strength. The enemy suffers as many Wounds as the two totals differ.</p>' : ''}
    <div class="btnrow col"><button class="seal" data-v="n">Make Strikes</button>${bag.map(o => `<button class="who" data-mid="${o.id}" data-v="b${o.id}">Keep for later: ${esc(nm(o))}</button>`).join('')}${mince.map(o => `<button class="who" data-mid="${o.id}" data-v="m${o.id}">Mince: ${esc(nm(o))} <small>(Strength ${S(o).s}, ${o.w} Wound${o.w > 1 ? 's' : ''})</small></button>`).join('')}</div>`, w.side);
  return q.v === 'n' ? null : { k: q.v[0] === 'b' ? 'bag' : 'mince', t: G.models[+q.v.slice(1)] };
}
async function doTrollMeal(w, k, groups, notes) {
  const t = k.t; if (!t || !t.alive || !w.alive) return;
  if (k.k === 'bag') {
    log(`Keep ’em for Later: ${nm(w)} stuffs ${nm(t)} into a bag.`, w.side);
    if (await steadfast(t, 'the bag', groups)) return;
    paralyse(t); t.bagged = 1; groups.push({ label: `Keep ’em for Later: ${nm(t)}`, side: w.side, dice: [], ok: true, res: 'Paralysed' }); notes.push(`Keep ’em for Later: ${nm(t)} is Paralysed.`); return;
  }
  await rollGate(groups, 'any', 'Mince ’em Fine', { text: `${nm(w)} against ${nm(t)}: a D6 + Strength each` });
  const a = d6(), b = d6(), sw = S(w).s, st = S(t).s, n = Math.abs(a + sw - b - st);
  groups.push({ label: `Mince ’em Fine: ${nm(w)} (D6 + ${sw})`, side: w.side, dice: [a] }, { label: `${nm(t)} (D6 + ${st})`, side: t.side, dice: [b], ok: n > 0, res: n ? `${n} Wound${n > 1 ? 's' : ''}` : 'no Wounds' });
  notes.push(`Mince ’em Fine: ${a + sw} against ${b + st}, ${n || 'no'} Wound${n === 1 ? '' : 's'} on ${nm(t)}.`); log(`Mince ’em Fine: ${nm(w)} against ${nm(t)}, ${a + sw} against ${b + st}: ${n || 'no'} Wound${n === 1 ? '' : 's'}.`, w.side);
  for (let i = 0; i < n && t.alive; i++) await wound(t, 'rider', w, groups);
}
/* Roast 'em Slowly (Bert): is he near enough to a Campfire (6", also with a warmer fire)? */
const roastFire = m => campfires().find(o => fireEdge(m, o) <= 6 + 1e-6) || null;
async function doRoast(w, t, groups, notes) {
  const o = roastFire(w); if (!o || !t || !t.alive || !w.alive) return;
  // in base contact with the fire, as far from his friends as can be
  const pals = alive(t.side).filter(m => m !== t && m.on == null); let best = null, bv = -1;
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, x = o.x + Math.sin(a) * (o.r + t.r + .01), z = o.z + Math.cos(a) * (o.r + t.r + .01); if (endBlocked(t, x, z)) continue; const v = Math.min(30, ...pals.map(m => Math.hypot(m.x - x, m.z - z))); if (v > bv) { bv = v; best = [x, z]; } }
  log(`Roast ’em Slowly: ${nm(w)} ${best ? `puts ${nm(t)} by the fire` : `holds ${nm(t)} to the flames`}.`, w.side);
  if (best) { const x0 = t.x, z0 = t.z; t.x = best[0]; t.z = best[1]; animPath(t, [[x0, z0], best]); }
  const safe = flag(t, 'fireImmune'); if (!safe) t.ablaze = 1;
  groups.push({ label: `Roast ’em Slowly: ${nm(t)}`, side: w.side, dice: [], ok: !safe, res: safe ? 'immune to fire' : 'Set Ablaze' }); notes.push(`Roast ’em Slowly: ${nm(t)} ${safe ? 'does not burn' : 'is Set Ablaze beside the Campfire'}.`); G.ver++;
}
/* Squash 'em to Jelly (Tom): a Strength 6 hit on every enemy he was Engaged with; who survives it is Prone */
async function doSquash(w, foes, groups, notes) {
  log(`Squash ’em to Jelly: ${nm(w)} sits down on his foes.`, w.side); notes.push(`Squash ’em to Jelly: a Strength 6 hit on ${foes.length} enem${foes.length === 1 ? 'y' : 'ies'}.`);
  for (const o of foes) {
    if (!o.alive) continue; const cav = isCav(o);
    await woundRoll({ src: w, str: 6, tgt: o, groups, label: `Squash ’em to Jelly S6 → ${nm(o)}` });
    if (cav && o.alive && isCav(o)) await woundRoll({ src: w, str: 6, tgt: o, part: 'mount', groups, label: `Squash ’em to Jelly S6 → ${MOUNTS[o.mount.key].naam}` });
    if (o.alive && !o.prone && !flag(o, 'immovable') && !o.engine) await knockOver(o, groups, w);
  }
}
/* the end of the battle: whoever still lies Paralysed in a bag counts as slain */
function emptyBags() { for (const m of alive().filter(m => m.bagged && m.paralysed)) kill(m, 'is still in the bag when the battle ends and counts as slain (Keep ’em for Later)'); }
/* ================= Wolf Pack of Angmar ================= */
/* Feral Charge: Knock to the Ground as if it were Cavalry, but no Extra Attack; lost against Cavalry in the Combat */
const feral = m => !!flag(m, 'feralCharge') || (armyOf(m) === 'WPA' && kwHas(m, 'Warg'));
const feralCharging = (m, foes) => feral(m) && !isCav(m) && m.st.charged && !m.st.overCharge && !m.st.chargeTerrain && !m.fx.transfix && foes.every(o => !isCav(o) && kwHas(o, 'Infantry')) && !readied(foes);
/* Howl of the Wolf Pack: once per game at the start of a Fight Phase, while the General is there to howl */
const howling = side => G && G.sides && G.sides[side] && G.sides[side].key === 'WPA' && G.sides[side].howl === G.turn;
async function wolfHowl() {
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s], gen = sd.general != null ? G.models[sd.general] : null; if (sd.key !== 'WPA' || sd.howl || !gen || !gen.alive || hiddenM(gen) || gen.paralysed) continue;
    const n = alive(s).filter(m => engaged(m)).length; if (!n) continue;
    const go = isAI(s) ? !window.AI || !AI.wolfHowl || AI.wolfHowl(s, gen)
      : (await ask(`<h3>Howl of the Wolf Pack</h3><p>Once per game: until the End Phase all friendly models have +1 Fight and re-roll To Wound rolls of a natural 1 in Strikes. ${n} of your models ${n === 1 ? 'is' : 'are'} in combat now.</p><div class="btnrow"><button class="seal" data-v="n">Not yet</button><button data-v="y">Howl now</button></div>`, s)).v === 'y';
    if (go) { sd.howl = G.turn; G.ver++; log(`Howl of the Wolf Pack: ${nm(gen)} howls. The pack has +1 Fight and re-rolls natural 1s To Wound this turn.`, s); }
  }
}
