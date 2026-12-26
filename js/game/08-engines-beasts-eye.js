/* War Table – rules engine, part 8 of 16: the Great Eye, Siege Engines and War Beasts. The parts share their names and load in this order (index.html). */
/* ================= The Great Eye (Army of the Great Eye) =================
   A 25mm Great Eye Marker starts in the army's deployment zone. At the end of each Move Phase its owner rolls a D6: on a 2+ the owner
   places it anywhere within 6" of where it was, on a 1 the opponent places it within 12". It never overlaps a model's base (models may end
   on it). Friends treat it as a banner; enemies within 3" suffer -1 to Courage and Intelligence Tests. An enemy Ringbearer (not Sauron)
   wearing the Ring within 3" of it in the End Phase is slain on a 3+. */
const eyeNear = m => !!(G && G.props && G.props.some(o => o.kind === 'greatEye' && !o.gone && o.owner !== m.side && Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= 3 + 1e-6));
const eyeClear = (x, z) => Math.abs(x) <= HALF - .5 && Math.abs(z) <= HALF - .5 && !G.models.some(m => m.alive && !hiddenM(m) && m.on == null && Math.hypot(x - m.x, z - m.z) < m.r + .5);
function placeGreatEye() {
  for (const side of ['good', 'evil']) {
    if (G.sides[side].key !== 'AGE') continue;
    const sg = edgeSg(side), cz = sg * (HALF - zoneDepth() / 2);
    let x = 0, z = cz;
    for (let k = 0; k < 300 && !eyeClear(x, z); k++) { const a = k * 2.39996, rr = .3 * Math.sqrt(k); x = Math.sin(a) * rr; z = cz + Math.cos(a) * rr * .5; }
    G.props.push({ id: 450 + (side === 'good' ? 0 : 1), kind: 'greatEye', owner: side, x, z, r: .5 });
  }
}
/* the spots it can go to: a ring of points within reach (and staying put), each with what it would do */
function eyeSpots(o, reach) {
  const out = [{ x: o.x, z: o.z, why: 'stays where it is' }];
  for (let ring = 1; ring <= 4; ring++) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, d = reach * ring / 4, x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d; if (eyeClear(x, z)) out.push({ x, z }); }
  return out;
}
function eyeScore(o, p) {   // for the owner: how many enemies (Heroes and Ringbearers count more) it would watch over
  let v = 0;
  for (const m of alive(other(o.owner))) if (!m.engine && m.on == null && Math.hypot(m.x - p.x, m.z - p.z) - m.r - o.r <= 3) v += (m.ringOn ? 6 : 0) + (isHero(m) ? 2 : 1);
  for (const m of alive(o.owner)) if (!m.engine && engaged(m) && Math.hypot(m.x - p.x, m.z - p.z) - m.r - o.r <= 3) v += .5;
  return v;
}
async function moveGreatEye() {
  for (const o of liveProps().filter(o => o.kind === 'greatEye')) {
    await rollGate(null, o.owner, 'The Great Eye', { text: 'On a 1 the opponent moves it' });
    const groups = [], r = d6(), mover = r >= 2 ? o.owner : other(o.owner), reach = r >= 2 ? 6 : 12;
    groups.push({ label: 'The Great Eye', side: o.owner, dice: [r], ok: r >= 2, res: r >= 2 ? `${SIDE[o.owner].naam} moves it (6″)` : `Sauron is distracted: ${SIDE[mover].naam} moves it (12″)` });
    tray('The Great Eye', groups);
    const spots = eyeSpots(o, reach);
    let p;
    if (isAI(mover)) p = window.AI && AI.greatEye ? AI.greatEye(o, spots, mover) : spots.slice().sort((a, b) => (mover === o.owner ? -1 : 1) * (eyeScore(o, a) - eyeScore(o, b)))[0];
    else {
      // offer the useful spots: next to each enemy model in reach (for the owner) or as far from its own models as it can go (for the opponent)
      const opts = [];
      const add = (q, t) => { if (q && !opts.some(z => Math.hypot(z.x - q.x, z.z - q.z) < .8)) opts.push(Object.assign({ txt: t }, q)); };
      add(spots[0], 'Leave it where it is');
      const ranked = spots.slice(1).map(q => ({ q, v: eyeScore(o, q) })).sort((a, b) => mover === o.owner ? b.v - a.v : a.v - b.v);
      for (const { q, v } of ranked.slice(0, 30)) { if (opts.length >= 7) break; const foes = alive(other(o.owner)).filter(m => m.on == null && !m.engine && Math.hypot(m.x - q.x, m.z - q.z) - m.r - o.r <= 3); add(q, `${fmt(Math.hypot(q.x - o.x, q.z - o.z))} away · watches ${foes.length ? foes.slice(0, 3).map(nm).join(', ') + (foes.length > 3 ? ` +${foes.length - 3}` : '') : 'no one'}`); }
      const a = await ask(`<h3>The Great Eye</h3><p>${mover === o.owner ? 'Place' : 'Sauron is distracted: you place'} the Great Eye Marker within ${reach}″ of where it is. ${mover === o.owner ? 'Enemies within 3″ of it suffer −1 to Courage and Intelligence Tests; your models treat it as a banner.' : 'Move it away from your models.'}</p><div class="btnrow col">${opts.map((q, i) => `<button data-v="${i}" ${i ? '' : 'class="seal"'}>${esc(q.txt)}</button>`).join('')}</div>`, mover);
      p = opts[+a.v] || spots[0];
    }
    if (p && (p.x !== o.x || p.z !== o.z)) { log(`${SIDE[mover].naam} moves the Great Eye ${fmt(Math.hypot(p.x - o.x, p.z - o.z))}.`, o.owner); o.x = p.x; o.z = p.z; }
    G.ver++; refresh();
  }
}
async function greatEyeRing() {
  for (const o of liveProps().filter(o => o.kind === 'greatEye')) for (const m of alive(other(o.owner)).filter(m => m.ringOn && m.uid !== 'sauron' && Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r <= 3 + 1e-6)) {
    await rollGate(null, o.owner, 'The Great Eye', { text: `${nm(m)} wears the Ring: he succumbs`, need: 3 });
    const r = d6(); tray('The Great Eye', [{ label: `${nm(m)} wears the Ring under the Eye (3+ he succumbs)`, side: o.owner, dice: [r], ok: r >= 3, res: r >= 3 ? 'succumbs' : 'resists' }]);
    if (r >= 3) kill(m, 'succumbs to Sauron under the Great Eye');
  }
}
/* ================= Siege Engines (Rules Manual 2024, p.150-153) =================
   An engine is a model (m.engine) that never Activates, has no Control Zone, is never Engaged and never counts as a model.
   Its crew (m.siegeOf = engine id; the Siege Veteran is a Minor Hero) work it from base contact. */
const baseTouch = (a, b) => edge(a, b) <= .06;   // plain base contact (touching() leaves engines and War Beast riders out)
const engOf = e => U(e).engine;
/* Siege Targets are hit where they are aimed; everything else is a Battlefield Target and the shot may scatter */
const siegeTarget = t => !!(flag(t, 'warBeast') || flag(t, 'colossal') || (t.engine && engOf(t).large));
/* the models that fire it: as many as it needs (two for a Large engine, one for a Small), its own crew first */
const carriesCatapult = m => !!flag(m, 'catapult');   // the Gundabad Catapult Troll: a model that shoots as a Siege Engine, without crew
function siegeFiring(e) {
  if (carriesCatapult(e)) return [e];
  const k = engOf(e).large ? 2 : 1;
  const ok = alive(e.side).filter(o => o !== e && !o.engine && o.on == null && baseTouch(o, e) && !engaged(o) && !o.fx.transfix && !o.paralysed);
  const rank = o => (o.siegeOf === e.id ? 0 : 10) + (engOf(e).trollLoader && o.uid === 'catapult_troll' ? -2 : 0) + (isHero(o) ? -1 : 0);
  return ok.sort((a, b) => rank(a) - rank(b)).slice(0, k);
}
/* its crew's Shoot value: the worst of those who fire it. Siege crew can work any engine of their army; anyone else counts as untrained, 6+ */
const crewShoot = (e, crew) => Math.max(...crew.map(o => o.siegeOf != null ? S(o).sh : 6)) + (e.st.rotated ? 1 : 0);
const vetOf = (e, crew) => crew.find(o => isHero(o) && o.siegeOf === e.id && flag(o, 'siegeVet'));
/* Rapid Fire (Gondor Avenger Bolt Thrower): D6 shots a turn, each a normal shooting attack (doShoot). Swift Reload rolls two dice and takes the highest */
function rapidShots(e, groups) {
  const dice = e.ammo && e.ammo.swift ? [d6(), d6()] : [d6()], n = e.st.rapid = Math.max(...dice);
  groups.push({ label: `Rapid Fire: ${nm(e)}${dice.length > 1 ? ' (Swift Reload: the highest of two)' : ''}`, side: e.side, dice, ok: true, res: `${n} shot${n > 1 ? 's' : ''}` });
  log(`${nm(e)}: Rapid Fire, ${n} shot${n > 1 ? 's' : ''} this turn.`, e.side);
}
function engineCanShoot(e) {
  const k = engOf(e).large ? 2 : 1;
  if ((e.st.shots || 0) >= (engOf(e).rapid && e.st.rapid || 1)) return 'has already shot';
  if (e.st.moved) return 'was moved this turn';
  if (alive(other(e.side)).some(o => baseTouch(o, e))) return 'an enemy is in base contact with it';
  if (siegeFiring(e).length < k) return `needs ${k} crew in base contact who are not in a fight`;
  return '';
}
/* the 45° Arc of Sight straight ahead of the engine */
function inArc(e, t) { const a = Math.atan2(t.x - e.x, t.z - e.z), d = Math.hypot(t.x - e.x, t.z - e.z) || 1, w = Math.PI / 8 + Math.atan(t.r / d); let k = a - e.rot; while (k > Math.PI) k -= Math.PI * 2; while (k < -Math.PI) k += Math.PI * 2; return Math.abs(k) <= w; }
function siegeInfo(e, t) {
  const E = engOf(e);
  if (E.rapid) {   // it shoots as a normal missile weapon does, but still only within its Arc of Sight
    const i = shotInfoPlain(e, t);
    if (t.side === e.side) i.err = 'choose an enemy'; else if (!i.err && !inArc(e, t)) i.err = 'outside its 45° Arc of Sight: turn it in the Move Phase';
    return i;
  }
  const r = edge(e, t), l = los(e, t);
  let err = '';
  const eng = engaged(t);
  const seen = l.vis > 0 || (E.arcing && alive(e.side).some(o => o !== e && !o.engine && canSee(o, t)));
  if (t.side === e.side) err = 'choose an enemy';
  else if (r < E.min) err = `too close (at least ${E.min}″)`;
  else if (r > E.max) err = `out of range (${E.max}″)`;
  else if (!carriesCatapult(e) && !inArc(e, t)) err = 'outside its 45° Arc of Sight: turn it in the Move Phase';
  else if (!seen) err = E.arcing ? 'no friendly model can see the target' : 'no line of sight';
  else if (eng && e.side === 'good') err = 'Good never shoots into a fight';
  else if (e.side === 'good' && E.area && alive('good').some(o => edge(o, t) <= 2)) err = 'a friend is too close to the target';
  const inway = E.arcing ? [] : shotInfoPlain(e, t).inway;
  if (!err && e.side === 'good' && inway.some(o => o.side === 'good')) err = 'a friend is in the way';
  return { err, r, l, inway, eng };
}
function shotInfoPlain(m, e) { const k = m.engine; m.engine = 0; try { return shotInfo(m, e); } finally { m.engine = k; } }
/* someone picks a model from a list (the opponent, for scatter); AI players pick for themselves */
async function pickModel(side, title, text, list, may) {
  if (isAI(side)) return window.AI && AI.siegeScatter ? AI.siegeScatter(side, list, may) : (may ? null : list.sort((a, b) => (U(a).pts || 0) - (U(b).pts || 0))[0]);
  const r = await ask(`<h3>${esc(title)}</h3><p>${text}</p><div class="btnrow col">${list.map((o, i) => `<button data-v="${i}">${esc(nm(o))} (${SIDE[o.side].naam})</button>`).join('')}${may ? '<button data-v="x" class="seal">No one: the shot misses</button>' : ''}</div>`, side);
  return r.v === 'x' ? null : list[+r.v];
}
/* Ballistae Assault (Corsair Fleets): once both sides have deployed, before the first turn, one Corsair Ballista may make a shooting attack */
async function ballistaeAssault() {
  for (const side of ['good', 'evil']) {
    if (G.sides[side].key !== 'COR') continue;
    const shots = [];
    for (const e of alive(side).filter(m => m.uid === 'cor_ballista' && !engineCanShoot(m)))
      for (const t of alive(other(side)).filter(t => !hiddenM(t) && t.on == null && !siegeInfo(e, t).err)) shots.push({ e, t });
    if (!shots.length) continue;
    const worth = t => (t.engine ? 0 : U(t).pts || 0) + (isHero(t) ? 1000 : 0);
    shots.sort((a, b) => worth(b.t) - worth(a.t) || edge(a.e, a.t) - edge(b.e, b.t));
    let k = 0;
    if (!isAI(side)) {
      const seen = new Set(), list = shots.map((s, i) => ({ s, i })).filter(({ s }) => { const key = s.e.id + nm(s.t); return seen.has(key) ? false : seen.add(key); });   // one button for each kind of target: its nearest model
      const v = (await ask(`<h3>Ballistae Assault</h3><p>Before the first turn one Corsair Ballista may shoot. Choose its target.</p><div class="btnrow col">${list.map(({ s, i }) => `<button data-v="${i}">${esc(nm(s.t))} (${fmt(edge(s.e, s.t))})</button>`).join('')}<button data-v="x" class="seal">Do not shoot</button></div>`, side)).v;
      if (v === 'x') continue;
      k = +v;
    }
    const was = [G.phase, G.active, G.sh];
    log('Ballistae Assault: a Corsair Ballista shoots before the battle begins.', side);
    G.phase = 'shoot'; G.active = side; G.sh = { sub: 'normal' };
    try { await doSiegeShot(shots[k].e, shots[k].t); } finally { [G.phase, G.active, G.sh] = was; }
  }
}
async function doSiegeShot(e, t) {
  const why = canShoot(e); if (why) return flash(`${nm(e)}: ${why}.`);
  const info = siegeInfo(e, t); if (info.err) return flash('Cannot shoot: ' + info.err);
  const E = engOf(e), crew = siegeFiring(e), vet = vetOf(e, crew), foe = other(e.side);
  // the War Catapult may hurl Severed Heads instead
  let heads = false;
  if (e.ammo && e.ammo.heads) heads = isAI(e.side) ? !!(window.AI && AI.siegeHeads && AI.siegeHeads(e, t)) : (await ask(`<h3>${esc(nm(e))}: ammunition</h3><div class="btnrow col"><button class="seal" data-v="rock">Rocks (Strength ${E.s})</button><button data-v="heads">Severed Heads: the target and every enemy within 3″ take a Courage Test or flee</button></div>`, e.side)).v === 'heads';
  const aim = t.howdah && t.howdah.w > 0 && !heads ? await aimHowdah(e, t) : 'rider';
  busy = true;
  const groups = [];
  await rollGate(groups, e.side, `${nm(e)} shoots`, { text: `at ${nm(t)}` });
  e.st.shots = 1; e.st.shot = 1; for (const c of crew) c.st.shot = 1;
  arrowFx(e, t);
  // the Catapult Troll shoots by itself: after any Move it only hits on a natural 6, and it turns to a target outside its arc
  const own = carriesCatapult(e), trained = o => own || o.siegeOf != null, turned = e.st.rotated || (own && !inArc(e, t)), only6 = own && e.st.moved > 0;
  if (own) { e.rot = Math.atan2(t.x - e.x, t.z - e.z); snapRot(e); }
  // To Hit with the crew's Shoot value (the worst of the firing crew; untrained crew count as 6+), 1 worse if it was turned
  let need = only6 ? 6 : Math.max(...crew.map(o => trained(o) ? S(o).sh : 6)) + (turned ? 1 : 0) + (warded(t, e.side) ? 1 : 0) + mirrorGlare(t, e.side);
  let h = d6();
  const troll = E.trollLoader && crew.some(o => o.uid === 'catapult_troll');
  if (troll && h < need && h < 6) { groups.push({ label: 'Troll Loader: re-roll the To Hit roll', side: e.side, dice: [h] }); h = d6(); }
  const nat = h;
  if (vet && h < need && h < 6) h = await askMight(vet, h, Math.min(6, need), 'To Hit roll');
  const hit = nat === 6 || h >= need;
  const crewTxt = own ? (only6 ? 'moved: natural 6 only' : 'no crew needed') : crew.map(o => trained(o) ? nm(o) : nm(o) + ' (untrained, 6+)').join(', ');
  groups.push({ label: `${nm(e)} shoots (${Math.min(6, need)}+${turned && !only6 ? ', turned this turn' : ''}) · ${crewTxt}`, side: e.side, dice: [h], ok: hit, res: hit ? 'hit' : 'miss' });
  if (own && nat === 1 && engaged(e)) { groups.push({ label: `The Catapult malfunctions: ${nm(e)} suffers a Wound`, side: e.side, dice: [] }); log(`The Catapult malfunctions in the press of the fight: ${nm(e)} suffers a Wound.`, e.side); await wound(e, 'rider', null, groups); }
  if (!hit) { log(`${nm(e)}'s shot goes wide.`, e.side); tray('Siege Engine', groups); busy = false; afterAction(); return true; }
  // a Battlefield Target: roll on the Scatter Table
  let act = t;
  if (!siegeTarget(t)) {
    let sc = d6(); if (vet && sc < 6) sc = await askMight(vet, sc, 6, 'Scatter roll (6 = Dead On)');
    const rad = E.accurate ? 3 : 6;
    const near = side => G.models.filter(o => o.alive && o !== t && !hiddenM(o) && o.on == null && !siegeTarget(o) && (!side || o.side === side) && edge(o, t) <= rad && (E.arcing || canSee(e, o)));
    if (sc === 1) {
      const pick = await pickModel(foe, 'Wide of the Mark', `${esc(SIDE[foe].naam)} may choose any Battlefield Target within ${rad}″ of ${esc(nm(t))}, from either army, to be hit instead — or let the shot miss.`, near(null), true);
      groups.push({ label: 'Scatter: Wide of the Mark', side: e.side, dice: [sc], ok: !!pick, res: pick ? nm(pick) : 'misses' });
      if (!pick) { log(`${nm(e)}'s shot falls wide of the mark.`, e.side); tray('Siege Engine', groups); busy = false; afterAction(); return true; }
      act = pick;
    } else if (sc <= 5) {
      const list = near(foe), pick = list.length ? await pickModel(foe, 'Slight Deviation', `${esc(SIDE[foe].naam)} chooses which of its own models within ${rad}″ of ${esc(nm(t))} is hit instead.`, list, false) : null;
      groups.push({ label: 'Scatter: Slight Deviation', side: e.side, dice: [sc], ok: true, res: pick ? nm(pick) : 'Dead On' });
      if (pick) act = pick;
    } else groups.push({ label: 'Scatter: Dead On', side: e.side, dice: [sc], ok: true, res: nm(t) });
  }
  // In The Way: a Direct Shot makes the usual tests; an Arcing Shot only the Howdah above a War Beast
  let part = act === t && aim === 'howdah' ? 'howdah' : 'rider';
  if (!E.arcing) {
    const iw = shotInfoPlain(e, act);
    for (const p of iw.l.pieces) { const r = d6(); const ok = r >= 4; groups.push({ label: `In The Way: ${p.label}`, side: e.side, dice: [r], ok, res: ok ? 'past it' : 'blocked' }); if (!ok) { act = null; break; } }
    if (act) for (const o of iw.inway) { const r = d6(); const ok = r >= 4; groups.push({ label: `In The Way: ${nm(o)}`, side: e.side, dice: [r], ok, res: ok ? 'past it' : 'hit' }); if (!ok) { act = o; part = 'rider'; break; } }
  }
  if (act && E.arcing && part === 'rider' && act.howdah && act.howdah.w > 0) { const r = d6(), ok = r >= 4; groups.push({ label: 'In The Way: the Howdah', side: e.side, dice: [r], ok, res: ok ? 'past it' : 'the Howdah' }); if (!ok) part = 'howdah'; }
  if (!act) { log(`${nm(e)}'s shot is stopped on the way.`, e.side); tray('Siege Engine', groups); busy = false; afterAction(); return true; }
  log(`${nm(e)} hits ${part === 'howdah' ? 'the Howdah of ' : ''}${nm(act)}${act !== t ? ' (the shot scattered)' : ''}.`, e.side);
  const src = vet || e;
  if (heads) {
    // Severed Heads: no To Wound roll; the target and every enemy within 3" take a Courage Test or flee
    const hit3 = [act].concat(alive(foe).filter(o => o !== act && !o.engine && o.on == null && edge(o, act) <= 3));
    G.headsN = (G.headsN || 0) + 1;
    for (const o of hit3) if (o.alive && o.side === foe && !(await courage(o, 'heads' + G.headsN, groups))) kill(o, 'flees in horror from the severed heads');
  } else if (siegeTarget(act) || part === 'howdah') {
    // a Siege Target: one Wound (Wall-breaker: the best of two rolls and D3 Wounds); Flaming Ammunition re-rolls a failed roll
    const D = partD(act, part), nd = woundNeed(E.s, D);
    let ok = false;
    if (nd) {
      const one = () => { let v = Math.max(d6(), E.wallBreaker ? d6() : 0); if (E.bladed && v === 1) { groups.push({ label: 'Bladed Bolts: re-roll the 1 To Wound', side: e.side, dice: [1] }); v = d6(); } return v; };
      const roll = async () => { let v = one(); if (vet && v < nd[0]) v = await askMight(vet, v, nd[0], 'To Wound roll'); let good = v >= nd[0]; if (good && nd[1]) { let v2 = one(); good = v2 >= nd[1]; } return { v, good }; };
      let r = await roll(); if (!r.good && e.ammo && e.ammo.flame) { groups.push({ label: 'Flaming Ammunition: re-roll the failed To Wound roll', side: e.side, dice: [r.v] }); r = await roll(); }
      ok = r.good; groups.push({ label: `Wound S${E.s} → ${part === 'howdah' ? 'the Howdah' : nm(act)} (D${D}${E.wallBreaker ? ', Wall-breaker: best of two' : ''})`, side: e.side, dice: [r.v], ok, res: ok ? 'wound' : 'no wound' });
    } else groups.push({ label: `Wound S${E.s} vs D${D}`, side: 'n', dice: [], ok: false, res: 'cannot wound' });
    if (ok) { const n = E.wallBreaker ? d3() : 1; if (n > 1) groups.push({ label: `Wall-breaker: ${n} Wounds`, side: e.side, dice: [n] }); for (let k = 0; k < n && act.alive; k++) await wound(act, part, src, groups); }
  } else {
    // a Battlefield Target is knocked Prone, and a Wound slays it outright (half its Wounds when its Defence or Wounds is 10 or more)
    const big = U(act).stats[4] >= 10 || act.wMax >= 10, cav = isCav(act);
    const piercing = E.piercing && S(act).s <= 5;
    if (!flag(act, 'immovable') && !act.engine) { knockDown(act); groups.push({ label: `${nm(act)} is knocked Prone by the shot`, side: e.side, dice: [] }); }
    await woundRoll({ src, str: E.s, tgt: act, part: 'rider', slay: big ? 0 : 1, mult: big ? Math.floor(act.wMax / 2) : 0, noMight: !vet, natReroll: !!E.bladed, groups, label: `Wound S${E.s} → ${nm(act)}` });
    if (act.alive && passOn(act)) await woundRoll({ src, str: E.s, tgt: act, part: 'pass', slay: 1, noMight: !vet, natReroll: !!E.bladed, groups, label: `Wound S${E.s} → ${UNITS[act.pass.uid].name}` });
    if (cav && act.alive && isCav(act)) await woundRoll({ src, str: E.s, tgt: act, part: 'mount', slay: 1, noMight: !vet, natReroll: !!E.bladed, groups, label: `Wound S${E.s} → ${MOUNTS[act.mount.key].naam}` });
    if (piercing && act.alive) await flingBack(e, act, groups);
    // Area Effect: every other model within 2" suffers a Strength 5 hit and, if it survives, is knocked Prone
    if (E.area) for (const o of G.models.filter(o => o.alive && o !== act && o.on == null && !hiddenM(o) && edge(o, act) <= 2)) {
      await woundRoll({ src, str: 5, tgt: o, noMight: 1, groups, label: `Area Effect S5 → ${nm(o)}` });
      if (o.alive && !o.prone && !flag(o, 'immovable') && !o.engine) knockDown(o);
    }
  }
  tray('Siege Engine', groups);
  G.ver++; busy = false; afterAction();
  return true;
}
/* Piercing Shot: a model of Strength 5 or less is flung D6" straight away from the engine; models it passes over suffer a
   Strength 5 hit and are knocked Prone; hitting impassable terrain or a model of Strength 6+ stops it, and both suffer a Strength 6 hit */
async function flingBack(e, t, groups) {
  const n = d6(), dx = (t.x - e.x) / (Math.hypot(t.x - e.x, t.z - e.z) || 1), dz = (t.z - e.z) / (Math.hypot(t.x - e.x, t.z - e.z) || 1);
  groups.push({ label: `Piercing Shot: ${nm(t)} is flung back`, side: e.side, dice: [n], ok: true, res: n + '″' });
  const passed = new Set(); let x = t.x, z = t.z, stopBy = null, wall = '';
  for (let d = .1; d <= n + 1e-6; d += .1) {
    const nx = t.x + dx * d, nz = t.z + dz * d;
    if (Math.abs(nx) > HALF - t.r || Math.abs(nz) > HALF - t.r) { wall = 'the board edge'; break; }
    const tb = terrainBlock(nx, nz, t.r, 1); if (tb) { wall = tb; break; }
    const o = G.models.find(o => o.alive && o !== t && o.on == null && !hiddenM(o) && Math.hypot(nx - o.x, nz - o.z) < o.r + t.r - .05);
    if (o && S(o).s >= 6) { stopBy = o; break; }
    if (o) passed.add(o.id);
    x = nx; z = nz;
  }
  for (const id of passed) { const o = G.models[id]; await woundRoll({ str: 5, tgt: o, noMight: 1, groups, label: `Flung into ${nm(o)}: S5` }); if (o.alive && !flag(o, 'immovable')) knockDown(o); }
  if (stopBy || (wall && wall !== 'the board edge')) {
    await woundRoll({ str: 6, tgt: t, noMight: 1, natReroll: !!engOf(e).bladed, groups, label: `${nm(t)} slams into ${stopBy ? nm(stopBy) : 'the ' + wall}: S6` });
    if (stopBy) await woundRoll({ str: 6, tgt: stopBy, noMight: 1, natReroll: !!engOf(e).bladed, groups, label: `${nm(stopBy)} is struck by ${nm(t)}: S6` });
  }
  if (t.alive) {
    // land clear of other models
    if (blockedAt(x, z, t, 0)) for (let k = 1; k < 120; k++) { const a = k * 2.39996, rr = .2 * Math.sqrt(k), px = x + Math.sin(a) * rr, pz = z + Math.cos(a) * rr; if (!blockedAt(px, pz, t, 0)) { x = px; z = pz; break; } }
    t.x = x; t.z = z; if (!t.prone && !flag(t, 'immovable')) knockDown(t); snap(t);
  }
  G.ver++;
}
/* moving or turning an engine: the models that started the Move Phase touching it push it, all at once, up to the Move of the slowest */
function enginePushers(e) { return (e.st.pushers || []).map(i => G.models[i]).filter(o => o && o.alive && baseTouch(o, e) && o.st.act !== 2 && !o.st.moved && !engaged(o) && !o.prone && !o.fx.transfix && !o.paralysed && o.side === e.side); }
function engineMoveWhy(e) {
  if (G.phase !== 'move' || e.side !== G.active) return 'not now';
  if (U(e).flags.static) return 'it is Static';
  if (e.st.moved || e.st.rotated) return 'it has already been moved this turn';
  if (alive(other(e.side)).some(o => baseTouch(o, e))) return 'an enemy is in base contact with it';
  const ps = enginePushers(e), n = ps.reduce((t, o) => t + (isMonster(o) ? 3 : 1), 0), k = engOf(e).large ? 3 : 2;
  if (n < k) return `it needs ${k} models that touched it at the start of the Move Phase and have not acted (Monsters count as three); it has ${n}`;
  return '';
}
async function engineOrder(e, x, z) {
  const why = engineMoveWhy(e); if (why) return flash(`${nm(e)}: ${why}.`);
  const r = await ask(`<h3>${esc(nm(e))}</h3><p>Its crew push it as one: it can move up to ${fmt(Math.min(...enginePushers(e).map(o => S(o).mv)))} or just turn. A moved engine cannot shoot this turn; a turned one shoots at −1 To Hit.</p><div class="btnrow col"><button class="seal" data-v="turn">Turn it to face there</button><button data-v="move">Push it there</button><button data-v="x">Cancel</button></div>`, e.side);
  if (r.v === 'x') return;
  return moveEngine(e, x, z, r.v === 'turn');
}
async function moveEngine(e, x, z, turnOnly) {
  const why = engineMoveWhy(e); if (why) return flash(`${nm(e)}: ${why}.`);
  const ps = enginePushers(e), mv = Math.min(...ps.map(o => S(o).mv)), ang = Math.atan2(x - e.x, z - e.z);
  let d = turnOnly ? 0 : Math.min(mv, Math.hypot(x - e.x, z - e.z));
  // the engine and its pushers move as one group: try the whole group k inches on, then put it back
  const dx = Math.sin(ang), dz = Math.cos(ang), grp = [e, ...ps], ok = k => {
    for (const o of grp) { o.x += dx * k; o.z += dz * k; }
    const bad = inDifficult(e.x, e.z) || grp.some(o => blockedAt(o.x, o.z, o, 1));
    for (const o of grp) { o.x -= dx * k; o.z -= dz * k; }
    return !bad;
  };
  // a straight push, stopped short of anything it cannot cross (Difficult Terrain, barriers, models)
  let go = 0; for (let k = .1; k <= d + 1e-6; k += .1) { if (!ok(k)) break; go = k; }
  d = go;
  const pts = [[e.x, e.z], [e.x + dx * d, e.z + dz * d]];
  e.rot = ang;
  if (d > .05) { e.x += dx * d; e.z += dz * d; e.st.moved = d; for (const o of ps) { const p0 = [[o.x, o.z]]; o.x += dx * d; o.z += dz * d; o.rot = ang; animPath(o, p0.concat([[o.x, o.z]])); } animPath(e, pts); }
  else { e.st.rotated = 1; snap(e); }
  for (const o of ps) { o.st.act = 2; o.st.moved = Math.max(o.st.moved || 0, d || .001); }
  log(d > .05 ? `${ps.map(nm).join(', ')} push the ${nm(e)} ${fmt(d)}.` : `${ps.map(nm).join(', ')} turn the ${nm(e)}.`, e.side);
  G.ver++; afterAction();
  return true;
}
/* the NPC turns its engines towards a target they cannot yet bear on */
async function aiEngines(side) {
  if (!isAI(side)) return;
  for (const e of alive(side).filter(m => m.engine)) {
    if (engineMoveWhy(e)) continue;
    const E = engOf(e), foes = alive(other(side)).filter(o => !o.engine && o.on == null && edge(e, o) >= E.min && edge(e, o) <= E.max);
    if (!foes.length || foes.some(o => inArc(e, o) && !siegeInfo(e, o).err)) continue;
    // towards the target that brings the most enemies it could then shoot into its arc; the nearest enemy when it can shoot nobody
    const rot = e.rot, face = o => { e.rot = Math.atan2(o.x - e.x, o.z - e.z); };
    foes.sort((a, b) => edge(e, a) - edge(e, b));
    const clear = foes.filter(o => { face(o); return !siegeInfo(e, o).err; }), n = o => { face(o); return clear.filter(q => inArc(e, q)).length; };
    const t = clear.length ? clear.map(o => ({ o, n: n(o) })).reduce((a, b) => b.n > a.n ? b : a).o : foes[0];
    e.rot = rot;
    await moveEngine(e, t.x, t.z, true);
  }
}
/* how far a point is from the line between two others */
function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(px - ax - dx * t, pz - az - dz * t); }
/* the ids of all models that were in a fight this turn, Supporting ones included */
function foughtIds() {
  const fought = new Set(); for (const f of G.fights || []) for (const k of ['good', 'evil']) { for (const i of f[k]) fought.add(i); for (const i of (f.sup && f.sup[k]) || []) fought.add(i); }
  return fought;
}
/* End Phase: an enemy in base contact with a Siege Engine that did nothing but move this turn (no shooting, casting or fighting,
   and no power cast on it) disables it */
function disableEngines() {
  const fought = foughtIds();
  for (const e of alive().filter(m => m.engine)) {
    const by = alive(other(e.side)).find(o => !o.engine && o.on == null && baseTouch(o, e) && !o.st.shot && !o.st.shots && !o.st.cast && !o.st.powered && !fought.has(o.id));
    if (by) { kill(e, `is disabled by ${nm(by)}`); }
  }
}
/* ================= War Beasts (Rules Manual 2024, p.92-97) =================
   A War Beast is a model of its own (flag warBeast) with a Commander riding it (m.on = the Beast's id, Beast.cmd = his id).
   Riders sit at fixed seats on the Beast, are never in base contact, have no Control Zone and never move themselves. */
const ridersOf = b => G.models.filter(o => o.alive && o.on === b.id);
window.WT_MODEL = id => G && G.models[id]; window.WT_RIDDEN = b => !!G && G.models.some(o => o.alive && o.on === b.id);   // for figmodel.js: the sculpt with or without a rider
function seatOf(m) { const b = G.models[m.on], s = (b && U(b).seats) || [[0, 0, 2]]; if (!m.seat && b && U(b).neckSeat && U(m).look.style === 'mahud') return U(b).neckSeat; return s[Math.min(m.seat || 0, s.length - 1)]; }
const baseY = m => heightAt(m.x, m.z) + (m.on != null && G && G.models[m.on] ? seatOf(m)[2] : 0);
function syncAboard(b) {
  const c = Math.cos(b.rot), sn = Math.sin(b.rot);
  for (const o of G.models.filter(o => o.on === b.id)) { const [lx, lz] = seatOf(o); o.x = b.x + lz * sn + lx * c; o.z = b.z + lz * c - lx * sn; o.rot = b.rot; }
}
/* the combined Strength of the enemies in base contact with a War Beast (those that charged it) */
const chargedStr = b => alive(other(b.side)).filter(o => touching(o, b)).reduce((t, o) => t + S(o).s, 0);
/* a straight Trample from the Beast's spot in direction ang over dist inches: where it stops and whom it meets on the way.
   Models in the way are listed in order; the Trample goes on past a model only if the Impact Hits slay it. */
function tramplePath(b, ang, dist, done = []) {
  const dx = Math.sin(ang), dz = Math.cos(ang), step = .1, met = [], seen = new Set(), crushed = [];
  let x = b.x, z = b.z, why = '';
  for (let d = step; d <= dist + 1e-6; d += step) {
    const nx = b.x + dx * d, nz = b.z + dz * d;
    if (Math.abs(nx) > HALF - b.r || Math.abs(nz) > HALF - b.r) { why = 'edge'; break; }
    const tb = terrainBlock(nx, nz, b.r, 0) || (LEDGES.length && !ledgeAt(b.x, b.z) && ledgeEdge(nx, nz, b.r) ? 'ledge' : ''); if (tb) { why = tb; break; }   // a War Beast does not climb
    const ar = areaAt(nx, nz); if (ar && ar.kind === 'wood') { why = 'woods'; break; }
    const pr = (G.props || []).find(o => !o.gone && !o.carried && !FLATPROP.includes(o.kind) && Math.hypot(nx - o.x, nz - o.z) < o.r + b.r - .02 && !(o.kind === 'dwarfMirror' && (crushed.includes(o) || crushed.push(o)))); if (pr) { why = propName(pr); break; }   // a Dwarven Mirror does not stop it
    for (const o of G.models) if (o.alive && o !== b && o.on == null && !seen.has(o.id) && !hiddenM(o) && Math.hypot(nx - o.x, nz - o.z) < o.r + b.r - .02) { seen.add(o.id); met.push({ id: o.id, x, z, beast: !!flag(o, 'warBeast'), done: done.includes(o.id) }); }
    x = nx; z = nz;
  }
  return { x, z, why, met, crushed, dist: Math.hypot(x - b.x, z - b.z) };
}
const trampleMv = b => { const c = G.models[b.cmd]; return S(b).mv + ((c && c.alive && c.fx.hmarch) || b.st.atDouble != null ? 3 : 0); };
async function impactHits(b, o, groups) {
  const [n0, str] = U(b).trample || [3, 6], n = b.bup && b.bup.tusk ? 4 : n0, cav = isCav(o);   // Tusk Weapons: 4 Impact Hits
  for (let i = 0; i < n && o.alive; i++) await woundRoll({ src: b, str, tgt: o, part: 'rider', noMight: 1, groups, label: `Trample S${str} → ${nm(o)}` });
  if (cav && o.alive && isCav(o)) for (let i = 0; i < n && isCav(o); i++) await woundRoll({ src: b, str, tgt: o, part: 'mount', noMight: 1, groups, label: `Trample S${str} → ${MOUNTS[o.mount.key].naam}` });
}
async function beastClash(b, o, groups) {   // two War Beasts meet: three Strength 8 hits each way
  for (let i = 0; i < 3 && o.alive; i++) await woundRoll({ src: b, str: 8, tgt: o, noMight: 1, groups, label: `War Beasts collide S8 → ${nm(o)}` });
  for (let i = 0; i < 3 && b.alive; i++) await woundRoll({ src: o, str: 8, tgt: b, noMight: 1, groups, label: `War Beasts collide S8 → ${nm(b)}` });
}
/* Trample (p.94): pivot to face the point, then move the full Move straight ahead; every model met suffers Impact Hits,
   a survivor stops the Beast in base contact (a charge, if it is an enemy). Two War Beasts suffer three S8 hits each.
   opt.stampede: the opponent has turned it; off the board it is lost with its riders, uncrossable terrain hits it three times at S8. */
async function doTrample(b, tx, tz, opt = {}) {
  const stampede = !!opt.stampede, rampage = !!opt.rampage;   // rampage: after a Heroic Combat (Monstrous Rampage), without a pivot
  if (!stampede && !rampage) {
    const why = canActivate(b, opt.forAI); if (why) return flash(`${nm(b)}: ${why}.`);
    if (b.st.moved) return flash(`${nm(b)} has already moved.`);
    if (b.stampede) return runStampede(b);
    if (!await beginActivation(b)) return;
    // no one riding it: a Courage Test with its own Courage, or it Stampedes at once
    if (!ridersOf(b).length) {
      const groups = []; G.stampN = (G.stampN || 0) + 1;
      const ok = await courage(b, 'riderless' + G.stampN, groups); tray('A War Beast without riders', groups);
      if (!ok) { log(`${nm(b)} has no one to steer it and Stampedes!`, b.side); return runStampede(b); }
    }
  }
  busy = true;
  const groups = [], x0 = b.x, z0 = b.z, cmd = G.models[b.cmd];
  // enemies that charged it are Trampled first, all at once, before it pivots
  const chargers = alive(other(b.side)).filter(o => touching(o, b));
  if (chargers.length) { log(`${nm(b)} tramples the models that charged it.`, b.side); for (const o of chargers) await impactHits(b, o, groups); }
  // pivot: not if its Commander is Transfixed (or otherwise cannot Activate)
  const fixed = !stampede && cmd && cmd.alive && cmd.on === b.id && (cmd.fx.transfix || cmd.paralysed);
  const ang = fixed || rampage ? b.rot : Math.atan2(tx - b.x, tz - b.z);
  if (fixed) log(`${nm(cmd)} cannot steer: ${nm(b)} lumbers straight ahead.`, b.side);
  b.rot = ang;
  const dist = stampede ? S(b).mv : trampleMv(b), path = tramplePath(b, ang, dist, chargers.map(o => o.id)), pts = [[x0, z0]];
  let ex = path.x, ez = path.z, stopBy = null;
  for (const hit of path.met) {
    const o = G.models[hit.id]; if (!o.alive) continue;
    if (hit.done) { stopBy = o; ex = hit.x; ez = hit.z; break; }   // a charger it already Trampled and that still stands in its way
    if (hit.beast) { await beastClash(b, o, groups); stopBy = o; ex = hit.x; ez = hit.z; break; }
    log(`${nm(b)} tramples ${nm(o)}.`, b.side);
    await impactHits(b, o, groups);
    if (!b.alive) break;
    if (o.alive) { stopBy = o; ex = hit.x; ez = hit.z; break; }
  }
  // the Beast stops just in base contact with a survivor
  if (stopBy) { const hx = ex, hz = ez, d = Math.hypot(stopBy.x - ex, stopBy.z - ez) || 1, k = (b.r + stopBy.r + .01) / d; ex = stopBy.x + (ex - stopBy.x) * k; ez = stopBy.z + (ez - stopBy.z) * k; if (blockedAt(ex, ez, b, 0, stopBy)) { ex = hx; ez = hz; } }
  // a Dwarven Mirror on the way is swept from the table; the Beast goes on as normal
  for (const o of dwarfMirrors()) if (path.crushed.includes(o) && segDist(o.x, o.z, x0, z0, ex, ez) < o.r + b.r + .02) { o.gone = 1; log(`${nm(b)} crushes a Dwarven Mirror.`, b.side); }
  pts.push([ex, ez]);
  b.x = ex; b.z = ez; syncAboard(b); b.st.moved = Math.max(.001, Math.hypot(ex - x0, ez - z0)); G.ver++;
  animPath(b, pts);
  if (stopBy && stopBy.alive && stopBy.side !== b.side && !flag(stopBy, 'warBeast')) { b.st.charged = 1; stopBy.rot = Math.atan2(b.x - stopBy.x, b.z - stopBy.z); snapRot(stopBy); }
  const moved = fmt(Math.hypot(ex - x0, ez - z0));
  log(`${nm(b)} ${stampede ? 'stampedes' : 'tramples'} ${moved}${stopBy && stopBy.alive ? `, stopped by ${nm(stopBy)}` : path.why && !stopBy ? ` and stops (${path.why === 'edge' ? 'the board edge' : path.why})` : ''}.`, b.side);
  if (stampede && b.alive) {
    if (path.why === 'edge' && !stopBy) { log(`${nm(b)} stampedes off the battlefield with all its riders.`, b.side); for (const o of ridersOf(b)) kill(o, 'is carried off the battlefield'); kill(b, 'stampedes off the battlefield'); }
    else if (path.why && path.why !== 'edge' && !stopBy) { for (let i = 0; i < 3 && b.alive; i++) await woundRoll({ str: 8, tgt: b, noMight: 1, groups, label: `Crashes into the ${path.why} S8 → ${nm(b)}` }); }
    b.st.stampeded = 1;
    b.stampede = 0;
  }
  if (groups.length) tray(stampede ? 'Stampede' : 'Trample', groups);
  if (rampage) b.st.act = 2; else if (!stampede) finishActivation(b); else b.st.act = 2;
  busy = false;
  if (!opt.quiet) afterAction();
  return true;
}
/* Stampede (p.97): the opponent turns the Beast to face any direction and it Tramples its full Move */
async function runStampede(b) {
  if (!b.alive) return;
  const foe = other(b.side);
  let ang;
  if (isAI(foe)) ang = window.AI && AI.stampedeDir ? AI.stampedeDir(b) : b.rot + Math.PI;
  else {
    const dirs = [['towards their own lines', Math.atan2(0 - b.x, edgeSg(b.side) * HALF - b.z)], ['straight ahead', b.rot], ['to its left', b.rot + Math.PI / 2], ['to its right', b.rot - Math.PI / 2], ['back the way it came', b.rot + Math.PI]];
    for (const o of alive(b.side).filter(o => o !== b && o.on == null && edge(o, b) <= S(b).mv).slice(0, 4)) dirs.push([`at ${nm(o)}`, Math.atan2(o.x - b.x, o.z - b.z)]);
    const r = await ask(`<h3>${esc(nm(b))} stampedes!</h3><p>You turn the enemy War Beast to face any direction; it then Tramples its full Move (${S(b).mv}″). Off the board it is lost with its riders.</p><div class="btnrow col">${dirs.map(([t], i) => `<button data-v="${i}" ${i ? '' : 'class="seal"'}>${esc(t)}</button>`).join('')}</div>`, foe);
    ang = dirs[+r.v][1];
  }
  log(`${nm(b)} Stampedes: ${SIDE[foe].naam} turns it loose.`, b.side);
  return doTrample(b, b.x + Math.sin(ang) * 10, b.z + Math.cos(ang) * 10, { stampede: true });
}
/* at the start of a side's Activations, its War Beasts that failed a Stampede test must go first and Stampede */
async function stampedes(side) { for (const b of alive(side).filter(m => flag(m, 'warBeast') && m.stampede)) { await runStampede(b); refresh(); } }
/* every Wound a War Beast suffers calls for a Courage Test with its Commander's Courage (Might and Will may help) */
async function stampedeTest(b, groups) {
  if (!b.alive) return;
  const c = G.models[b.cmd], useCmd = c && c.alive && c.on === b.id && !c.fx.transfix && !c.paralysed;
  G.stampN = (G.stampN || 0) + 1;
  const ok = await courage(useCmd ? c : b, 'stampede' + G.stampN, groups, { mod: b.bup && b.bup.foul ? -1 : 0 });   // Foul Temperament: -1
  if (!ok && !b.stampede) { b.stampede = 1; log(`${nm(b)} panics: it will Stampede at the start of its next Activation.`, b.side); }
}
/* models fall from a War Beast or its Howdah: Falling Damage (one S3 hit, one more per full inch beyond their height), then Prone beside it */
async function fallFrom(b, list, groups, why) {
  for (const o of list) {
    if (!o.alive) continue;
    const drop = seatOf(o)[2]; o.on = null;
    let spot = null;
    for (let k = 0; k < 80 && !spot; k++) { const a = k * 2.39996, d = (b.alive ? b.r + o.r + .05 : Math.sqrt(k / 80) * Math.max(0, b.r - o.r)) + Math.floor(k / 16) * .3, x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d; if (!blockedAt(x, z, o, 0, b.alive ? null : b)) spot = [x, z]; }
    if (spot) { o.x = spot[0]; o.z = spot[1]; }
    o.prone = 1; setProne(o); snap(o); refigure(o);
    if (drop > o.height) { const n = 1 + Math.floor(drop - o.height); log(`${nm(o)} falls ${why} (${n} Strength 3 hit${n > 1 ? 's' : ''}).`, o.side); for (let i = 0; i < n && o.alive; i++) await woundRoll({ str: 3, tgt: o, noMight: 1, groups, label: `Falling S3 → ${nm(o)}` }); }
  }
  G.ver++;
}
/* a Howdah reduced to 0 Wounds is destroyed: its riders fall */
async function howdahGone(b, groups) {
  b.howdah.w = 0; log(`The Howdah of ${nm(b)} is destroyed.`, b.side);
  if (b.gear.missile && U(b).archers) b.gear.missile = null;
  await fallFrom(b, ridersOf(b), groups, 'from the wrecked Howdah');
  refigure(b);
}
/* a slain War Beast: its Howdah is destroyed and its riders fall (Plenty of Orcs: the Great Beast's Orc Commander dies with it) */
async function beastSlain(b, groups) {
  for (const o of ridersOf(b)) if (flag(o, 'plentyOrcs')) kill(o, 'dies with the Great Beast');
  await fallFrom(b, ridersOf(b), groups, 'from the dying War Beast');
}
/* shooting at a War Beast with a Howdah: aim at the Beast or at the Howdah */
/* Sharpshooter (Rules Manual p.129): a model that targets a Cavalry model may choose its rider or its Mount.
   The player picks before the shot; the NPC, or a test that answers 'auto', takes the easier part (see easier()). */
async function aimCav(m, e) {
  if (isAI(m.side) || window.WT_TEST_AIMCAV === 'auto') return null;
  const mt = MOUNTS[e.mount.key], rd = partD(e, 'rider'), md = partD(e, 'mount');
  const r = await ask(`<h3>Aim at…</h3><p class="sub">Sharpshooter: ${esc(nm(m).split(',')[0])} may pick the rider or the Mount.</p><div class="btnrow col"><button class="seal" data-v="rider">The rider · ${esc(nm(e).split(',')[0])} · D${rd}</button><button data-v="mount">The ${esc(mt.naam)} · D${md}</button></div>`, m.side);
  return r.v;
}
async function aimHowdah(m, b) {
  if (isAI(m.side)) return window.AI && AI.aimHowdah ? AI.aimHowdah(m, b) : 'rider';
  const r = await ask(`<h3>Aim at…</h3><div class="btnrow col"><button class="seal" data-v="rider">${esc(nm(b))} · D${S(b).d}, ${b.w} Wound${b.w > 1 ? 's' : ''}</button><button data-v="howdah">its Howdah · D${b.howdah.d}, ${b.howdah.w} Wound${b.howdah.w > 1 ? 's' : ''}</button></div>`, m.side);
  return r.v;
}
