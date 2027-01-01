/* War Table – rules engine, part 4d: Pits of Dol Guldur and Rise of the Necromancer (js/data-dol-guldur.js). The parts share their names and load in this order (index.html). */
/* ================= To Wound ================= */
/* Wizard Hunters (Pits of Dol Guldur): Orc Warriors against a model that can cast; "You have something my master wants!" (the Keeper) against a Ring of Power */
const ringOfPower = t => !!(flag(t, 'narya') || flag(t, 'nenya') || flag(t, 'vilya') || t.gear.ringDurin || t.gear.ring);
const dolGuldurMod = (w, t) => (armyOf(w) === 'PDG' && !isHero(w) && kwHas(w, 'Orc') && (U(t).powers || []).length ? 1 : 0) + (flag(w, 'masterWants') && ringOfPower(t) ? 1 : 0);
/* Torturer (the Keeper): natural 1s after his first kill in Combat, every failed roll after his fifth. Angmar Arise (Slayer of Men): failed rolls against Heroes */
const dolGuldurNat = w => !!flag(w, 'torturer') && (w.deathN || 0) >= 1;
const dolGuldurRe = (w, t) => (!!flag(w, 'torturer') && (w.deathN || 0) >= 5) || (!!flag(w, 'slayerOfMen') && isHero(t));
/* Executioner (the Dark Headsman): a natural 6 among his own dice in this Duel */
const executioner = (D, w, side) => !!flag(w, 'executioner') && D.dice[side].some(d => d.mid === w.id && d.nat === 6);
/* the Ring hides nobody from a Ringwraith or from Sauron */
const seesRing = m => !!(flag(m, 'willOfEvil') || flag(m, 'oneOfNine'));

/* ================= Casting twice ================= */
/* Power of the Necromancer: two Casting Tests when he Activates, not with the same power and not at the same enemy. m.st.spell: the first one */
const maxCasts = m => flag(m, 'nazgulMaster') && armyOf(m) === 'RN' ? 2 : 1;
const castDone = m => (m.st.cast || 0) >= maxCasts(m);
const castAgain = (c, key, t) => { const s = c.st.spell; return !s || !c.st.cast ? '' : s.key === key ? 'he already tried this power this turn' : t && t.side !== c.side && t.id === s.t ? 'already the target of his first power' : ''; };
/* "His spirit has lost none of its potency": a free dice on top of the Will he spends */
const potency = m => flag(m, 'nazgulMaster') && armyOf(m) === 'RN' ? 1 : 0;

/* ================= Placing a model within reach of a spot ================= */
/* may model m be placed at x, z: within R" of c ({ x, z, r }); free: not touching c itself (a Marker); noFoe: not touching an enemy */
function spotWhy(m, x, z, { c, R, free, noFoe }) {
  const p = { x, z, r: m.r }, d = edge(p, c);
  if (d > R + 1e-6) return `more than ${R}″ away`;
  if (free && d <= .06) return 'in contact with the Marker';
  const b = blockedAt(x, z, m, 1); if (b) return b;
  if (noFoe && alive(other(m.side)).some(o => o.on == null && !kin(m, o) && edge(o, p) <= .06)) return 'in contact with an enemy';
  return '';
}
function spotsNear(m, o) {
  const out = [], far = o.c.r + o.R + m.r - .01;
  for (let d = o.free ? o.c.r + m.r + .08 : 0; d <= far + 1e-6; d += .5) for (let k = 0, n = d ? 20 : 1; k < n; k++) {
    const x = o.c.x + Math.sin(k / n * Math.PI * 2) * d, z = o.c.z + Math.cos(k / n * Math.PI * 2) * d; if (!spotWhy(m, x, z, o)) out.push({ x, z });
  }
  return out;
}
/* the player clicks the spot (G.placeW, as for the Watcher); the NPC and the tests pass their own choice. Resolves once the model stands there */
function pickSpot(m, o, text) {
  return new Promise(res => { G.placeW = Object.assign({ id: m.id, who: m.side, spot: 1, text, res }, o); refresh(); flash(text); });
}
function clickSpot(pt) {
  const w = G.placeW, m = G.models[w.id], why = spotWhy(m, pt.x, pt.z, w); if (why) return flash(`Not there: ${why}.`);
  const res = w.res; G.placeW = null; clearPrev(); if (res) res({ x: pt.x, z: pt.z });
}
function hoverSpot(e, pt) {
  const w = G.placeW, m = G.models[w.id], why = spotWhy(m, pt.x, pt.z, w);
  prevG.add(loop3(w.c.x, w.c.z, w.c.r + w.R, SIDE[w.who].hex, .6)); prevG.add(ghost(m, pt.x, pt.z, !why)); tipShow(e, why || 'here', !!why);
}
/* the spot the NPC likes: as near to an enemy as it can without standing in a Control Zone */
function nearFoeSpot(m, spots) {
  const foes = alive(other(m.side)).filter(o => o.on == null); if (!foes.length) return spots[0] || null;
  const v = p => { const d = Math.min(...foes.map(o => edge(o, { x: p.x, z: p.z, r: m.r }))); return d <= 1 ? 50 - d : d; };
  return spots.reduce((b, p) => { const s = v(p); return !b || s < b.s ? { x: p.x, z: p.z, s } : b; }, null);
}
function faceFoe(m) { const f = alive(other(m.side)).sort((a, b) => cdist(a, m) - cdist(b, m))[0]; if (f) m.rot = Math.atan2(f.x - m.x, f.z - m.z); }

/* ================= Unholy Resurrection (Nazgûl of Dol Guldur) ================= */
/* A slain Nazgûl leaves a Marker (a prop of kind 'unholy', mid: his id). While it lies there he is in reserve: not a casualty, not on the table.
   m.weak: a Magical Power or an Elven weapon slew him. */
const unholyMarks = () => liveProps().filter(o => o.kind === 'unholy');
function leaveMarker(m) {
  m.reserve = 1; G.props = G.props || [];
  G.props = G.props.filter(o => o.kind !== 'unholy' || o.mid !== m.id);
  G.props.push({ id: 900 + m.id, kind: 'unholy', owner: m.side, mid: m.id, x: m.x, z: m.z, r: .5 });
  log(`Unholy Resurrection: a Marker lies where ${nm(m)} fell. He rolls for it in the next Priority Phase.`, m.side);
}
function lostForGood(o) { const m = G.models[o.mid]; o.gone = 1; m.reserve = 0; G.ver++; }
/* Master of the Nazgûl: the range depends on the Will the Necromancer has left */
const masterRange = n => n.W >= 20 ? 18 : n.W >= 10 ? 12 : 6;
const nazgulMasterFor = (m, o) => alive(m.side).find(n => flag(n, 'nazgulMaster') && !hiddenM(n) && edge(n, o) <= masterRange(n) + 1e-6) || null;
async function unholyResurrection() {
  for (const o of unholyMarks()) {
    const m = G.models[o.mid], s = m.side, n = nazgulMasterFor(m, o), mod = (n ? 1 : 0) - (m.weak ? 1 : 0);
    await rollGate(null, s, 'Unholy Resurrection', { text: nm(m), need: Math.max(1, 3 - mod) });
    const r = d6(), tot = r + mod, short = 3 - tot, pay = short > 0 && n && castWill(n) >= short ? short : 0; let spent = 0;
    if (pay) {
      // the Necromancer needs at least one Will Point for himself (Will of Evil); the NPC keeps a small store as well
      const go = isAI(s) ? castWill(n) >= short + 4 : (await ask(`<h3>Master of the Nazgûl</h3><p>${esc(nm(m))} rolled <b>${tot}</b> and needs 3. Shall the Necromancer spend ${pay} of his ${will(n)} Will Points to bring him back?</p><div class="btnrow"><button class="seal" data-v="y">Spend ${pay} Will</button><button data-v="n">Let him go</button></div>`, s)).v === 'y';
      if (go) { spendWill(n, pay); spent = pay; }
    }
    const ok = tot + spent >= 3;
    tray(`Turn ${G.turn} · Unholy Resurrection`, [{ label: `${nm(m)} (3+)${n ? ' +1 the Necromancer' : ''}${m.weak ? ' -1 magic or Elven weapon' : ''}${spent ? ` +${spent} Will` : ''}`, side: s, dice: [r], ok, res: ok ? 'he returns' : 'gone for good' }]);
    o.gone = 1; G.ver++;
    if (!ok) { lostForGood(o); log(`${nm(m)} is gone for good.`, s); continue; }
    const at = { c: { x: o.x, z: o.z, r: o.r }, R: 3, free: 1 }, spots = spotsNear(m, at);
    const p = !spots.length ? null : isAI(s) ? nearFoeSpot(m, spots) : await pickSpot(m, at, `${nm(m)} returns: click where he stands, within 3″ of his Marker and not touching it.`);
    Object.assign(m, { alive: 1, reserve: 0, slain: 0, w: m.wMax, x: p ? p.x : o.x, z: p ? p.z : o.z, prone: 0, paralysed: 0, ablaze: 0, st: {}, fx: {}, weak: 0 });
    faceFoe(m); refigure(m); G.ver++;
    log(`Unholy Resurrection: ${nm(m)} returns to the battle${spent ? ` (${spent} Will of the Necromancer)` : ''}.`, s); refresh();
  }
}
/* when the battle ends the Markers are taken away, and those models are casualties */
function unholyEnd() { for (const o of unholyMarks()) lostForGood(o); }
/* f() counts as if the battle ended now */
function asIfOver(f) {
  const ms = unholyMarks().map(o => G.models[o.mid]); for (const m of ms) m.reserve = 0;
  try { return f(); } finally { for (const m of ms) m.reserve = 1; }
}

/* ================= Before the Move Phase: Unnatural Speed, Spiritual Displacement, Shattered Spirit ================= */
async function wraithSteps() {
  for (const s of [G.priority, other(G.priority)]) {
    for (const m of alive(s).filter(m => flag(m, 'unnaturalSpeed') && m.on == null)) await stepTo(m, { c: { x: m.x, z: m.z, r: m.r }, R: 3, noFoe: 1 }, 'Unnatural Speed', 'within 3″ of where he stands');
    const ks = alive(s).filter(m => flag(m, 'displacement')); if (ks.length !== 2) continue;
    let m = ks[0];
    if (isAI(s)) { const d = k => Math.min(99, ...alive(other(s)).map(o => edge(o, k))); m = d(ks[0]) > d(ks[1]) ? ks[0] : ks[1]; }
    else {
      const r = await ask(`<h3>Spiritual Displacement</h3><p>One Abyssal Knight may be placed within 3″ of the other, not touching an enemy. They stand ${fmt(edge(ks[0], ks[1]))} apart.</p><div class="btnrow col">${ks.map((k, i) => `<button data-v="${i}">Place the one ${engaged(k) ? 'in combat' : `${fmt(Math.min(99, ...alive(other(s)).map(o => edge(o, k))))} from the enemy`}${k.w < k.wMax ? ', wounded' : ''}</button>`).join('')}<button class="seal" data-v="n">Leave them</button></div>`, s);
      if (r.v === 'n') continue; m = ks[+r.v] || ks[0];
    }
    const o = ks.find(k => k !== m); await stepTo(m, { c: { x: o.x, z: o.z, r: o.r }, R: 3, noFoe: 1 }, 'Spiritual Displacement', 'within 3″ of the other Abyssal Knight', 1);
  }
}
async function stepTo(m, at, name, where, asked) {
  const spots = spotsNear(m, at); if (!spots.length) return;
  let p = null;
  if (isAI(m.side)) {
    // the NPC only uses it to come nearer, and stays where he already stands in a good place
    const near = q => Math.min(99, ...alive(other(m.side)).map(o => edge(o, q))), b = nearFoeSpot(m, spots);
    if (b && near(m) > 1 && near({ x: b.x, z: b.z, r: m.r }) < near(m) - 1) p = b;
  } else {
    if (!asked && (await ask(`<h3>${name}</h3><p>${esc(nm(m))} may now be placed ${where}, not touching an enemy. This is not a Move.</p><div class="btnrow"><button class="seal" data-v="y">Place him</button><button data-v="n">Leave him</button></div>`, m.side)).v !== 'y') return;
    p = await pickSpot(m, at, `${name}: click where ${nm(m)} goes, ${where}.`);
  }
  if (!p) return;
  m.x = p.x; m.z = p.z; faceFoe(m); snap(m); G.ver++; log(`${name}: ${nm(m)} vanishes and appears again.`, m.side); refresh();
}
/* Shattered Spirit (Thráin): a failed Intelligence Test hands him to the opponent for the turn (madden, as for Denethor); a passed double makes him fierce */
async function shatteredSpirit() {
  for (const m of alive().filter(m => flag(m, 'shattered') && !m.mad)) {
    const groups = []; await intGate(m, groups); let ok = intTest(m, groups);
    const d = groups.filter(g => g.dice && g.dice.length === 2).pop(), twin = ok && !!d && d.dice[0] === d.dice[1];
    if (!ok && armyOf(m) === 'PDG' && alive(m.side).some(k => k.uid === 'dungeon_keeper' && edge(k, m) <= 6 + 1e-6)) { ok = true; groups.push({ label: 'Thráin’s Imprisonment: the Keeper is near', side: m.side, dice: [], ok: true, res: 'counts as passed' }); }
    tray('Shattered Spirit', groups);
    if (twin) { m.st.spirit = 1; G.ver++; log(`Shattered Spirit: the old fire wakes in ${nm(m)}. 3 Attacks, Strength 4 and Fearless this turn.`, m.side); }
    else if (ok) log(`Shattered Spirit: ${nm(m)} keeps his wits this turn.`, m.side);
    else { madden(m); log(`Shattered Spirit: ${nm(m)} fails his Intelligence Test. ${SIDE[m.mad].naam} controls him this turn.`, m.side); flash(`Shattered Spirit: ${SIDE[m.mad].naam} controls ${nm(m)} this turn.`); }
  }
}
const madName = m => flag(m, 'shattered') ? 'Shattered Spirit' : 'Broken Mind';
/* while the opponent controls Thráin nobody can shoot at him or aim a power at him; his own army may fight him, unlike Denethor's */
const outOfReach = m => !!(m.mad && flag(m, 'shattered'));
const sparedBy = (side, m) => ownFriend(side, m) && !flag(m, 'shattered');

/* ================= Surprise Attack (Pits of Dol Guldur) ================= */
/* Once per game, while Azog is on the battlefield. auto: the side that already wins the roll by such a rule; then both are spent and the dice decide */
async function surpriseAttack(auto) {
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s], a = sd.key === 'PDG' && !sd.surprise && alive(s).find(m => m.uid === 'azog' && !hiddenM(m)); if (!a) continue;
    const use = isAI(s) ? !!window.AI && AI.surpriseAttack(s) : (await ask(`<h3>Surprise Attack</h3><p>Once per game your army may win the roll for Priority without rolling. It must then take Priority, and the enemy cannot declare a Heroic Move this turn.${auto ? ' The enemy has used such a rule too: the dice then decide, and both are spent.' : ''}</p><div class="btnrow"><button class="seal" data-v="y">Attack now</button><button data-v="n">Keep it</button></div>`, s)).v === 'y';
    if (!use) continue;
    sd.surprise = G.turn; auto = auto ? null : s; log('Surprise Attack: Azog strikes before the enemy is ready.', s);
  }
  return auto;
}
const surprised = m => G.sides[other(m.side)].surprise === G.turn;
/* Steadfast (the FAQ): such a Hero may still declare a Heroic Move after a passed Steadfast roll of his own, made once that turn */
async function surpriseSteadfast() {
  for (const m of alive().filter(m => surprised(m) && isHero(m) && steadfastBy(m))) if (await steadfast(m, 'the Surprise Attack')) m.st.unsurprised = 1;
}
