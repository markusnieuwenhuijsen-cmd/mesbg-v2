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
    let x = 0, z = cz; const ox = G.camp ? G.camp[side][0] * (HALF - zoneDepth() / 2) : 0; x = ox;
    for (let k = 0; k < 300 && !eyeClear(x, z); k++) { const a = k * 2.39996, rr = .3 * Math.sqrt(k); x = ox + Math.sin(a) * rr; z = cz + Math.cos(a) * rr * .5; }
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
  const rank = o => (o.siegeOf === e.id || o.gunOf === e.id ? 0 : 10) + (engOf(e).trollLoader && o.uid === 'catapult_troll' ? -2 : 0) + (isHero(o) ? -1 : 0);
  return ok.sort((a, b) => rank(a) - rank(b)).slice(0, k);
}
/* Windlance Trained (Girion, Bard the Bowman): m.gunOf is the Siege Engine he brought as an option. He is its only crew, but not bound to stay within 6" of it;
   he turns it alone and without the -1 To Hit */
const siegeTrained = o => o.siegeOf != null || o.gunOf != null;
const ownGunner = (e, list) => list.find(o => o.gunOf === e.id && flag(o, 'windlanceTrained'));
const turnPen = (e, crew) => e.st.rotated && !(e.st.turnedBy != null && ownGunner(e, crew) && ownGunner(e, crew).id === e.st.turnedBy) ? 1 : 0;
/* its crew's Shoot value: the worst of those who fire it. Siege crew can work any engine of their army; anyone else counts as untrained, 6+ */
const crewShoot = (e, crew) => Math.max(...crew.map(o => siegeTrained(o) ? S(o).sh : 6)) + turnPen(e, crew);
const vetOf = (e, crew) => crew.find(o => isHero(o) && ((o.siegeOf === e.id && flag(o, 'siegeVet')) || o.gunOf === e.id));
/* Rapid Fire (Gondor Avenger Bolt Thrower): D6 shots a turn, each a normal shooting attack (doShoot). Swift Reload rolls two dice and takes the highest */
function rapidShots(e, groups) {
  const dice = e.ammo && e.ammo.swift ? [d6(), d6()] : [d6()], n = e.st.rapid = Math.max(...dice);
  groups.push({ label: `Rapid Fire: ${nm(e)}${dice.length > 1 ? ' (Swift Reload: the highest of two)' : ''}`, side: e.side, dice, ok: true, res: `${n} shot${n > 1 ? 's' : ''}` });
  log(`${nm(e)}: Rapid Fire, ${n} shot${n > 1 ? 's' : ''} this turn.`, e.side);
}
/* The Old Twirly Whirlies (Iron Hills Ballista): until the end of the turn a line runs from the Ballista to the model it hit (G.twirl). A shot of Strength 6 or
   lower may not cross it or aim at a model within 3" of it; one of Strength 7 or higher that hits is cancelled on a 5+ (twirlRoll) */
const twirls = () => (G.twirl || []).filter(t => t.turn === G.turn);
function twirlDist(px, pz, a) { const dx = a.x2 - a.x1, dz = a.z2 - a.z1, k = Math.max(0, Math.min(1, ((px - a.x1) * dx + (pz - a.z1) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(px - a.x1 - dx * k, pz - a.z1 - dz * k); }
function twirlCross(m, e) {
  const side = (ax, az, bx, bz, px, pz) => (bx - ax) * (pz - az) - (bz - az) * (px - ax);
  return twirls().some(t => twirlDist(e.x, e.z, t) - e.r <= 3 + 1e-6 ||
    (side(t.x1, t.z1, t.x2, t.z2, m.x, m.z) * side(t.x1, t.z1, t.x2, t.z2, e.x, e.z) <= 0 && side(m.x, m.z, e.x, e.z, t.x1, t.z1) * side(m.x, m.z, e.x, e.z, t.x2, t.z2) <= 0));
}
async function twirlRoll(m, e, groups) {
  if (!twirlCross(m, e)) return false;
  await rollGate(groups, other(m.side), 'The Old Twirly Whirlies', { text: `The shot of ${nm(m)} is cancelled`, need: 5 });
  const r = d6(), ok = r >= 5;
  groups.push({ label: `The Old Twirly Whirlies: the shot of ${nm(m)} (5+ cancelled)`, side: other(m.side), dice: [r], ok, res: ok ? 'cancelled' : 'gets through' });
  if (ok) log(`The Old Twirly Whirlies: the shot of ${nm(m)} is caught in the air.`, m.side);
  return ok;
}
function engineCanShoot(e) {
  if (isCharge(e)) return 'a Demolition Charge does not shoot';
  const k = engOf(e).large ? 2 : 1;
  if ((e.st.shots || 0) >= (engOf(e).rapid && e.st.rapid || 1)) return 'has already shot';
  if (e.st.looseDone) return 'had its chance with the Heroic Shoot';
  if (e.st.moved) return 'was moved this turn';
  if (alive(other(e.side)).some(o => baseTouch(o, e))) return 'an enemy is in base contact with it';
  if (siegeFiring(e).length < k) return `needs ${k} crew in base contact who are not in a fight`;
  return '';
}
/* the 45° Arc of Sight straight ahead of the engine (half: how many degrees to either side) */
function inArc(e, t, half = 22.5) { const a = Math.atan2(t.x - e.x, t.z - e.z), d = Math.hypot(t.x - e.x, t.z - e.z) || 1, w = half * Math.PI / 180 + Math.atan(t.r / d); let k = a - e.rot; while (k > Math.PI) k -= Math.PI * 2; while (k < -Math.PI) k += Math.PI * 2; return Math.abs(k) <= w; }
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
  // The Black Arrow (Bard with his own Windlance): once per game, declared before the To Hit roll
  const archer = ownGunner(e, crew); let black = false;
  if (archer && flag(archer, 'blackArrow') && !archer.blackArrow) {
    black = isAI(e.side) ? !window.AI || !AI.blackArrow || AI.blackArrow(archer, t)
      : (await ask(`<h3>The Black Arrow</h3><p>Once per game ${esc(nm(archer))} may shoot the Black Arrow. Against ${esc(nm(t))} he then re-rolls a failed To Hit roll and failed In The Way Tests, and a hit does not scatter.</p><div class="btnrow"><button class="seal" data-v="n">An ordinary bolt</button><button data-v="y">Shoot the Black Arrow</button></div>`, e.side)).v === 'y';
    if (black) { archer.blackArrow = 1; log(`${nm(archer)} shoots the Black Arrow at ${nm(t)}!`, e.side); }
  }
  const aim = t.howdah && t.howdah.w > 0 && !heads ? await aimHowdah(e, t) : 'rider';
  busy = true;
  const groups = [];
  await rollGate(groups, e.side, `${nm(e)} shoots`, { text: `at ${nm(t)}` });
  e.st.shots = 1; e.st.shot = 1; for (const c of crew) c.st.shot = 1;
  arrowFx(e, t);
  // the Catapult Troll shoots by itself: after any Move it only hits on a natural 6, and it turns to a target outside its arc
  const own = carriesCatapult(e), trained = o => own || siegeTrained(o), turned = turnPen(e, crew) || (own && !inArc(e, t)), blind = tooDark(e, t), only6 = blind || own && e.st.moved > 0;   // blind: Fighting at Night, further than 12" away
  if (own) { e.rot = Math.atan2(t.x - e.x, t.z - e.z); snapRot(e); }
  // To Hit with the crew's Shoot value (the worst of the firing crew; untrained crew count as 6+), 1 worse if it was turned
  let need = only6 ? 6 : Math.max(...crew.map(o => trained(o) ? S(o).sh : 6)) + (turned ? 1 : 0) + (warded(t, e.side) ? 1 : 0) + mirrorGlare(t, e.side);
  let h = d6();
  const troll = E.trollLoader && crew.some(o => o.uid === 'catapult_troll');
  if (troll && h < need && h < 6) { groups.push({ label: 'Troll Loader: re-roll the To Hit roll', side: e.side, dice: [h] }); h = d6(); }
  if (h < need && h < 6 && crew.every(o => dragonBane(o, t))) { groups.push({ label: 'Bring down the Dragon: re-roll the To Hit roll', side: e.side, dice: [h] }); h = d6(); }
  const walls = armyOf(e) === 'AUH' && e.uid === 'uruk_ballista';   // Break the Walls: To Hit and Scatter rolls of a 1 are re-rolled
  if (walls && h === 1) { groups.push({ label: 'Break the Walls: re-roll the 1 To Hit', side: e.side, dice: [h] }); h = d6(); }
  if (black && h < need && h < 6) { groups.push({ label: 'The Black Arrow: re-roll the To Hit roll', side: e.side, dice: [h] }); h = d6(); }
  const nat = h;
  if (vet && !blind && h < need && h < 6) h = await askMight(vet, h, Math.min(6, need), 'To Hit roll');
  const hit = nat === 6 || !blind && h >= need;
  const crewTxt = own ? (only6 && !blind ? 'moved: natural 6 only' : 'no crew needed') : crew.map(o => trained(o) ? nm(o) : nm(o) + ' (untrained, 6+)').join(', ');
  groups.push({ label: `${nm(e)} shoots (${Math.min(6, need)}+${turned && !only6 ? ', turned this turn' : ''}${blind ? ', a natural 6 only: too dark to aim' : ''}) · ${crewTxt}`, side: e.side, dice: [h], ...raised(nat, h), ok: hit, res: hit ? 'hit' : 'miss' });
  if (own && nat === 1 && engaged(e)) { groups.push({ label: `The Catapult malfunctions: ${nm(e)} suffers a Wound`, side: e.side, dice: [] }); log(`The Catapult malfunctions in the press of the fight: ${nm(e)} suffers a Wound.`, e.side); await wound(e, 'rider', null, groups); }
  if (!hit) { log(`${nm(e)}'s shot goes wide.`, e.side); tray('Siege Engine', groups); busy = false; afterAction(); return true; }
  if (await twirlRoll(e, t, groups)) { tray('Siege Engine', groups); busy = false; afterAction(); return true; }
  // a Battlefield Target: roll on the Scatter Table
  let act = t;
  if (black && !siegeTarget(t)) groups.push({ label: 'The Black Arrow: Dead On, without a Scatter roll', side: e.side, dice: [], ok: true, res: nm(t) });
  else if (!siegeTarget(t)) {
    let sc = d6();
    if (walls && sc === 1) { groups.push({ label: 'Break the Walls: re-roll the Scatter roll of a 1', side: e.side, dice: [sc] }); sc = d6(); }
    if (sc < 6 && isMonster(t) && ownGunner(e, crew)) { sc++; groups.push({ label: `Windlance Trained: +1 on the Scatter Table against a Monster`, side: e.side, dice: [] }); }
    const scWas = sc; if (vet && sc < 6) sc = await askMight(vet, sc, 6, 'Scatter roll (6 = Dead On)');
    const rad = E.accurate ? 3 : 6;
    const near = side => G.models.filter(o => o.alive && o !== t && !hiddenM(o) && o.on == null && !siegeTarget(o) && (!side || o.side === side) && edge(o, t) <= rad && (E.arcing || clearView(e, o)));
    if (sc === 1) {
      const pick = await pickModel(foe, 'Wide of the Mark', `${esc(SIDE[foe].naam)} may choose any Battlefield Target within ${rad}″ of ${esc(nm(t))}, from either army, to be hit instead — or let the shot miss.`, near(null), true);
      groups.push({ label: 'Scatter: Wide of the Mark', side: e.side, dice: [sc], ok: !!pick, res: pick ? nm(pick) : 'misses' });
      if (!pick) { log(`${nm(e)}'s shot falls wide of the mark.`, e.side); tray('Siege Engine', groups); busy = false; afterAction(); return true; }
      act = pick;
    } else if (sc <= 5) {
      const list = near(foe), pick = list.length ? await pickModel(foe, 'Slight Deviation', `${esc(SIDE[foe].naam)} chooses which of its own models within ${rad}″ of ${esc(nm(t))} is hit instead.`, list, false) : null;
      groups.push({ label: 'Scatter: Slight Deviation', side: e.side, dice: [sc], ...raised(scWas, sc), ok: true, res: pick ? nm(pick) : 'Dead On' });
      if (pick) act = pick;
    } else groups.push({ label: 'Scatter: Dead On', side: e.side, dice: [sc], ...raised(scWas, sc), ok: true, res: nm(t) });
  }
  // In The Way: a Direct Shot makes the usual tests; an Arcing Shot only the Howdah above a War Beast
  let part = act === t && aim === 'howdah' ? 'howdah' : 'rider';
  const way = () => { let r = d6(); if (r < 4 && black) { groups.push({ label: 'The Black Arrow: re-roll the In The Way Test', side: e.side, dice: [r] }); r = d6(); } else if (r < 4 && vet && vet.fx.haccuracy) { groups.push({ label: `Heroic Accuracy: ${nm(vet)} re-rolls the In The Way Test`, side: e.side, dice: [r] }); r = d6(); } return r; };
  if (!E.arcing) {
    const iw = shotInfoPlain(e, act);
    for (const p of iw.l.pieces) { const r = way(); const ok = r >= 4; groups.push({ label: `In The Way: ${p.label}`, side: e.side, dice: [r], ok, res: ok ? 'past it' : 'blocked' }); if (!ok) { act = null; break; } }
    if (act) for (const o of iw.inway) { const r = way(); const ok = r >= 4; groups.push({ label: `In The Way: ${nm(o)}`, side: e.side, dice: [r], ok, res: ok ? 'past it' : 'hit' }); if (!ok) { act = o; part = 'rider'; break; } }
  }
  if (act && E.arcing && part === 'rider' && act.howdah && act.howdah.w > 0) { const r = d6(), ok = r >= 4; groups.push({ label: 'In The Way: the Howdah', side: e.side, dice: [r], ok, res: ok ? 'past it' : 'the Howdah' }); if (!ok) part = 'howdah'; }
  if (!act) { log(`${nm(e)}'s shot is stopped on the way.`, e.side); tray('Siege Engine', groups); busy = false; afterAction(); return true; }
  log(`${nm(e)} hits ${part === 'howdah' ? 'the Howdah of ' : ''}${nm(act)}${act !== t ? ' (the shot scattered)' : ''}.`, e.side);
  if (flag(e, 'twirly')) { (G.twirl = twirls()).push({ turn: G.turn, x1: e.x, z1: e.z, x2: act.x, z2: act.z }); log(`The Old Twirly Whirlies: no shot of Strength 6 or lower may cross the line from the Ballista to ${nm(act)}, or aim within 3″ of it, this turn.`, e.side); }
  const src = vet || e, shooter = vet || crew[0] || e;
  if (heads) {
    // Severed Heads: no To Wound roll; the target and every enemy within 3" take a Courage Test or flee
    const hit3 = [act].concat(alive(foe).filter(o => o !== act && !o.engine && o.on == null && edge(o, act) <= 3));
    G.headsN = (G.headsN || 0) + 1;
    for (const o of hit3) if (o.alive && o.side === foe && !(await courage(o, 'heads' + G.headsN, groups))) kill(o, 'flees in horror from the severed heads');
  } else if (siegeTarget(act) || part === 'howdah') {
    // a Siege Target: one Wound (Wall-breaker: the best of two rolls and D3 Wounds); Flaming Ammunition re-rolls a failed roll
    const D = partD(act, part), nd = woundNeed(E.s, D);
    const hate = armyOf(e) === 'GD' && kwHas(shooter, 'Dale') ? hatredOf(shooter, act) : 0;   // Bring down the Dragon
    const dark = nightMod(act, part), bonus = hate + dark;
    let ok = false;
    if (nd) {
      const one = () => { let v = Math.max(d6(), E.wallBreaker ? d6() : 0); if (E.bladed && v === 1) { groups.push({ label: 'Bladed Bolts: re-roll the 1 To Wound', side: e.side, dice: [1] }); v = d6(); } return { nat: v, v: Math.min(6, v + bonus) }; };
      const roll = async () => { const r1 = one(), add = { nat: r1.nat, mod: bonus, might: 0 }; let v = r1.v; if (vet && v < nd[0]) v = await askMight(vet, v, nd[0], 'To Wound roll', add); add.might = v - r1.v; let good = v >= nd[0]; if (good && nd[1]) { good = one().v >= nd[1]; } return { v, good, add }; };
      let r = await roll(); if (!r.good && e.ammo && e.ammo.flame) { groups.push({ label: 'Flaming Ammunition: re-roll the failed To Wound roll', side: e.side, dice: [r.v], add: [r.add] }); r = await roll(); }
      ok = r.good; groups.push({ label: `Wound S${E.s} → ${part === 'howdah' ? 'the Howdah' : nm(act)} (D${D}${E.wallBreaker ? ', Wall-breaker: best of two' : ''}${hate ? `, Hatred ${signed(hate)}` : ''}${dark ? ', in the dark +1' : ''})`, side: e.side, dice: [r.v], add: [r.add], ok, res: ok ? 'wound' : 'no wound' });
    } else groups.push({ label: `Wound S${E.s} vs D${D}`, side: 'n', dice: [], ok: false, res: 'cannot wound' });
    const scale = part === 'rider' && act === t && nat === 6 && !!flag(act, 'missingScale');   // Missing Scale (Smaug): as many Wounds as the Strength of the shot
    if (scale && ok) groups.push({ label: `Missing Scale: ${E.s} Wounds`, side: e.side, dice: [] });
    if (ok) { const n = scale ? E.s : E.wallBreaker ? d3() : 1; if (n > 1 && !scale) groups.push({ label: `Wall-breaker: ${n} Wounds`, side: e.side, dice: [n] }); for (let k = 0; k < n && act.alive; k++) await wound(act, part, src, groups); }
  } else {
    // a Battlefield Target is knocked Prone, and a Wound slays it outright (half its Wounds when its Defence or Wounds is 10 or more)
    const big = U(act).stats[4] >= 10 || act.wMax >= 10, cav = isCav(act);
    const piercing = E.piercing && S(act).s <= 5;
    if (!flag(act, 'immovable') && !act.engine) { knockDown(act); groups.push({ label: `${nm(act)} is knocked Prone by the shot`, side: e.side, dice: [] }); }
    const hate = armyOf(e) === 'GD' && kwHas(shooter, 'Dale') ? hatredOf(shooter, act) : 0;   // Bring down the Dragon
    await woundRoll({ src, str: E.s, tgt: act, mod: hate, night: 1, part: 'rider', slay: big ? 0 : 1, mult: big ? Math.floor(act.wMax / 2) : 0, noMight: !vet, natReroll: !!E.bladed, groups, label: `Wound S${E.s} → ${nm(act)}` });
    if (act.alive && passOn(act)) await woundRoll({ src, str: E.s, tgt: act, night: 1, part: 'pass', slay: 1, noMight: !vet, natReroll: !!E.bladed, groups, label: `Wound S${E.s} → ${UNITS[act.pass.uid].name}` });
    if (cav && act.alive && isCav(act)) await woundRoll({ src, str: E.s, tgt: act, night: 1, part: 'mount', slay: 1, noMight: !vet, natReroll: !!E.bladed, groups, label: `Wound S${E.s} → ${MOUNTS[act.mount.key].naam}` });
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
/* Piercing Shot: a model of Strength 5 or less is flung D6" (the Windlance: D3") straight away from the engine; models it passes over suffer a
   Strength 5 hit and are knocked Prone; hitting impassable terrain or a model of Strength 6+ stops it, and both suffer a Strength 6 hit */
async function flingBack(e, t, groups) {
  const n = engOf(e).piercing === 'd3' ? d3() : d6(), dx = (t.x - e.x) / (Math.hypot(t.x - e.x, t.z - e.z) || 1), dz = (t.z - e.z) / (Math.hypot(t.x - e.x, t.z - e.z) || 1);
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
function engineMoveWhy(e, turnOnly) {
  if (G.phase !== 'move' || e.side !== G.active) return 'not now';
  if (isCharge(e)) return 'it is carried: select a model on foot that touches it, and choose Carry the Charge';
  if (U(e).flags.static) return 'it is Static';
  if (stoicStand(e)) return 'its crew cannot Move this Move Phase (Stoic Defence)';
  if (e.st.moved || e.st.rotated) return 'it has already been moved this turn';
  if (alive(other(e.side)).some(o => baseTouch(o, e))) return 'an enemy is in base contact with it';
  const ps = enginePushers(e), n = ps.reduce((t, o) => t + (isMonster(o) ? 3 : 1), 0), k = engOf(e).large ? 3 : 2;
  if (n < k && !(turnOnly && ownGunner(e, ps))) return `it needs ${k} models that touched it at the start of the Move Phase and have not acted (Monsters count as three); it has ${n}`;
  return '';
}
async function engineOrder(e, x, z) {
  const why = engineMoveWhy(e, true); if (why) return flash(`${nm(e)}: ${why}.`);
  const push = !engineMoveWhy(e), own = ownGunner(e, enginePushers(e));
  const r = await ask(`<h3>${esc(nm(e))}</h3><p>${push ? `Its crew push it as one: it can move up to ${fmt(Math.min(...enginePushers(e).map(o => S(o).mv)))} or just turn. A moved engine cannot shoot this turn; ` : ''}${own ? `${push ? 'if ' : ''}${esc(nm(own))} turns it by himself${push ? ', it shoots' : '. It then shoots'} without −1 To Hit.` : 'a turned one shoots at −1 To Hit.'}</p><div class="btnrow col"><button class="seal" data-v="turn">Turn it to face there</button>${push ? '<button data-v="move">Push it there</button>' : ''}<button data-v="x">Cancel</button></div>`, e.side);
  if (r.v === 'x') return;
  return moveEngine(e, x, z, r.v === 'turn');
}
async function moveEngine(e, x, z, turnOnly) {
  const why = engineMoveWhy(e, turnOnly); if (why) return flash(`${nm(e)}: ${why}.`);
  const own = turnOnly && ownGunner(e, enginePushers(e));   // he turns it by himself: nobody else spends his Activation on it
  const ps = own ? [own] : enginePushers(e), mv = Math.min(...ps.map(o => S(o).mv)), ang = Math.atan2(x - e.x, z - e.z);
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
  else { e.st.rotated = 1; if (own) e.st.turnedBy = own.id; snap(e); }
  for (const o of ps) { o.st.act = 2; o.st.moved = Math.max(o.st.moved || 0, d || .001); }
  log(d > .05 ? `${ps.map(nm).join(', ')} push the ${nm(e)} ${fmt(d)}.` : `${ps.map(nm).join(', ')} ${ps.length > 1 ? 'turn' : 'turns'} the ${nm(e)}.`, e.side);
  G.ver++; afterAction();
  return true;
}
/* the NPC turns its engines towards a target they cannot yet bear on */
async function aiEngines(side) {
  if (!isAI(side)) return;
  for (const e of alive(side).filter(m => m.engine)) {
    if (engineMoveWhy(e, true)) continue;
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
    const by = alive(other(e.side)).find(o => !o.engine && o.on == null && baseTouch(o, e) && !o.st.shot && !o.st.shots && !o.st.cast && !o.st.powered && !o.st.struck && !fought.has(o.id));
    if (by) { kill(e, `is disabled by ${nm(by)}`); }
  }
}
/* ================= Demolition Charge (Assault Upon Helm's Deep) =================
   A Heavy Object (Rules Manual p.135) that is a model of its own, built like a Siege Engine (m.engine): it never Activates, never counts as a model and is never
   Engaged. Its team knows it by m.demo. While a player aims a carry, m.st.lug is the id of the Charge and m.st.lugMate that of the second carrier. */
const isCharge = m => !!(m && m.engine && engOf(m).charge);
/* what friends can carry as a Heavy Object: the Demolition Charge, and the Goblin Scribe while he is not in combat */
const isLoad = m => isCharge(m) || !!(m && flag(m, 'immobile') && !engaged(m));
/* who can carry it: on foot, free to Activate and not Moved yet (Cavalry cannot carry a Heavy Object) */
const canLug = m => G.phase === 'move' && m.alive && m.on == null && !m.engine && !isCav(m) && !flag(m, 'warBeast') && !flag(m, 'chariot') && !flag(m, 'immobile') && !m.prone && !m.st.moved && !m.traitor && !stoicStand(m) && (!canActivate(m, true) || G.cur === m.id);
/* fn while these models are off the table: whoever carries the Charge walks through the place it stands on, and beside his mate */
function withoutThem(ms, fn) { const was = ms.map(o => o.alive); try { for (const o of ms) o.alive = 0; return fn(); } finally { ms.forEach((o, i) => { o.alive = was[i]; }); } }
/* the way on foot of a carrier, or null. With a Heavy Object in hand nobody Jumps or Climbs */
function lugPath(m, x, z, max) {
  if (Math.hypot(x - m.x, z - m.z) > max + 1e-6 || endTether(m, x, z)) return null;
  const p = Math.hypot(x - m.x, z - m.z) < .02 ? { pts: [[m.x, m.z], [x, z]], cost: 0 } : findPath(m, x, z, 'move');
  return p.err || p.cost > max + 1e-6 || crossings(m, p.pts).length ? null : p;
}
/* the shortest way into contact with it: he may pick it up on his way */
function lugReach(m, c) {
  if (baseTouch(m, c)) return { pts: [[m.x, m.z]], cost: 0 };
  const max = moveBudget(m); if (edge(m, c) > max) return null;
  const a0 = Math.atan2(m.x - c.x, m.z - c.z), d = c.r + m.r + .02;
  for (let k = 0; k < 12; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 6, p = lugPath(m, c.x + Math.sin(a) * d, c.z + Math.cos(a) * d, max); if (p) return p; }
  return null;
}
const loadName = c => isCharge(c) ? 'the Demolition Charge' : nm(c).replace(/^The /, 'the ');
const lugCharges = m => canLug(m) ? alive(m.side).filter(c => isLoad(c) && !c.st.lugged && !!lugReach(m, c)) : [];
const lugMates = (m, c) => baseTouch(m, c) ? alive(m.side).filter(o => o !== m && baseTouch(o, c) && canLug(o)) : [];
const lugTeam = m => [m, m.st.lugMate != null ? G.models[m.st.lugMate] : null].filter(Boolean);
function aimLug(m, c, mate) {
  if (m.st.lug === c && (m.st.lugMate == null ? mate == null : m.st.lugMate === mate)) { delete m.st.lug; delete m.st.lugMate; G.ver++; return; }
  const e = G.models[c]; if (!lugCharges(m).includes(e) || (mate != null && !lugMates(m, e).includes(G.models[mate]))) return;
  m.st.lug = c; if (mate == null) delete m.st.lugMate; else m.st.lugMate = mate;
  G.ver++; flash(`Click where ${loadName(e)} must stand; its carriers end touching it.`);
}
/* where the carriers end when the Charge goes to (x, z). One alone carries it at half of the Move he has left once he holds it (a Monster or a Burly model at full
   Move); two who touch it already carry it together at full Move. Returns { spots: [{ m, x, z, pts, cost }], budget } or { err } */
function lugPlan(c, ms, x, z) {
  if (c.st.lugged) return { err: 'it has already been moved this turn' };
  if (ms.some(m => !canLug(m))) return { err: 'its carriers cannot Activate' };
  if (ms.length > 1 && !ms.every(m => baseTouch(m, c))) return { err: 'both must touch it before they Move' };
  const m0 = ms[0], full = m => ms.length > 1 || flag(m, 'burly') || isMonster(m), first = ms.length > 1 ? null : lugReach(m0, c);
  if (ms.length < 2 && !first) return { err: `he cannot reach ${loadName(c)}` };
  const left = m => (moveBudget(m) - (first ? first.cost : 0)) / (full(m) ? 1 : 2), budget = Math.min(...ms.map(left));
  if (Math.hypot(x - c.x, z - c.z) > budget + 2 * (c.r + m0.r)) return { err: `too far: ${fmt(budget)} at most` };
  return withoutThem([c, ...ms], () => {
    const why = endBlocked(c, x, z); if (why) return { err: why };
    const seen = new Map(), a0 = Math.atan2(c.x - x, c.z - z), from = first && first.pts[first.pts.length - 1];
    const spot = (m, k) => {   // twelve places round it
      const key = m.id + '.' + k; if (seen.has(key)) return seen.get(key);
      const a = a0 + k * Math.PI / 6, d = c.r + m.r + .02, sx = x + Math.sin(a) * d, sz = z + Math.cos(a) * d, was = [m.x, m.z]; let p;
      try { if (from) [m.x, m.z] = from; p = lugPath(m, sx, sz, left(m)); } finally { [m.x, m.z] = was; }
      const r = p && { m, x: sx, z: sz, pts: first ? first.pts.concat(p.pts.slice(1)) : p.pts, cost: p.cost + (first ? first.cost : 0) }; seen.set(key, r); return r;
    };
    let best = null;
    for (let k = 0; k < 12; k++) {
      const p = spot(m0, k); if (!p) continue;
      if (ms.length < 2) { if (!best || p.cost < best.v) best = { v: p.cost, spots: [p] }; continue; }
      for (let j = 2; j <= 10; j++) {   // at least 60 degrees apart, so that they fit beside each other
        const q = spot(ms[1], (k + j) % 12); if (!q || Math.hypot(p.x - q.x, p.z - q.z) < ms[0].r + ms[1].r) continue;
        const v = Math.max(p.cost, q.cost) + (p.cost + q.cost) * .1 + Math.abs(j - 6) * .05; if (!best || v < best.v) best = { v, spots: [p, q] };
      }
    }
    return best ? { spots: best.spots, budget: full(m0) || !first ? budget : first.cost + budget } : { err: `no way there for ${ms.length > 1 ? 'both carriers' : 'him'} within ${fmt(budget)}` };
  });
}
async function doLug(c, ms, x, z, forAI) {
  for (const m of ms) if (mustCharge(m) || lustTargets(m).length || berserkTarget(m) || forcedCharges(m).length) return flash(`${nm(m)} can charge an enemy, so he must.`);
  const p = lugPlan(c, ms, x, z); if (p.err) return flash('Cannot carry it there: ' + p.err);
  const mate = ms[1], begun = !!mate && G.cur === ms[0].id; if (begun) G.cur = null;   // his Activation goes on after his mate has begun his
  if (mate && !await beginActivation(mate)) { delete ms[0].st.lugMate; afterAction(); return false; }   // the mate of a Broken army fled
  if (begun) G.cur = ms[0].id;
  if (!await beginActivation(ms[0])) { if (mate && mate.alive) { mate.st.act = 1; G.cur = mate.id; } afterAction(); return false; }
  if (mate) mate.st.act = 1;
  const g = ++grpSeq, at = { id: c.id, x: c.x, z: c.z };
  for (const m of ms) { delete m.st.lug; delete m.st.lugMate; undo.push({ id: m.id, x: m.x, z: m.z, rot: m.rot, prev: JSON.stringify(m.st), clean: !m.st.walked && !m.st.jumped, grp: g, lug: at }); }
  c.x = x; c.z = z; c.st.lugged = 1;
  const face = Math.hypot(x - at.x, z - at.z) > .05 ? Math.atan2(x - at.x, z - at.z) : ms[0].rot;
  for (const s of p.spots) {
    const m = s.m; m.x = s.x; m.z = s.z; m.rot = face; m.st.moved = (m.st.walked || 0) + s.cost || .001; animPath(m, s.pts);
    log(ms.length > 1 ? `${nm(m)} carries ${loadName(c)} ${fmt(m.st.moved)} together with ${nm(m === mate ? ms[0] : mate)}.` : `${nm(m)} carries ${loadName(c)} (${fmt(m.st.moved)}).`, m.side);
  }
  G.ver++; animPath(c, [[at.x, at.z], [x, z]]);
  for (const s of p.spots) { goldPickup(s.m, s.pts); artPickup(s.m, s.pts); }
  for (const m of ms) finishActivation(m);
  afterAction(); return true;
}
/* everyone an explosion at c would hurt: every model within 2", friend or foe */
const blastHits = (c, x = c.x, z = c.z) => G.models.filter(t => t.alive && t !== c && t.on == null && !hiddenM(t) && Math.hypot(t.x - x, t.z - z) - t.r - c.r <= 2 + 1e-6);
/* it may only be set off when it hits a Siege Target or at least two enemies */
const blastCounts = (c, x, z) => { const foes = blastHits(c, x, z).filter(t => t.side !== c.side && !isCharge(t)); return foes.some(siegeTarget) || foes.filter(t => !t.engine).length >= 2; };
/* Detonating the Charge: once in every Fight Phase, when the Heroic Combats have been fought. True when something went off: the Combats are then paired anew */
async function demolitions() {
  if (G.detTurn === G.turn || G.fights.some(f => !f.done && f.hc && f.hc.length) || !alive().some(isCharge)) return false;
  G.detTurn = G.turn; let boom = false; const was = busy;
  for (const c of G.models.filter(m => m.alive && isCharge(m))) {
    const m = c.alive && alive(c.side).find(o => flag(o, 'torch') && baseTouch(o, c) && !engaged(o) && !o.prone && !o.fx.transfix && !o.paralysed && !o.st.knocked);
    if (!m || !blastCounts(c)) continue;
    const hit = blastHits(c), foes = hit.filter(t => t.side !== c.side), own = hit.filter(t => t.side === c.side);
    const go = isAI(c.side) ? !window.AI || !AI.detonate || AI.detonate(c)
      : (await ask(`<h3>Detonate the Charge?</h3><p>${esc(nm(m))} may set off the Demolition Charge with a Courage Test. Every model within 2″ suffers the explosion: <b>${foes.length} ${foes.length === 1 ? 'enemy' : 'enemies'}</b> and <b>${own.length} of your own</b> (${esc(hit.map(nm).join(', '))}).</p><div class="btnrow"><button data-v="n">Not now</button><button class="seal" data-v="y">Light the fuse</button></div>`, c.side)).v === 'y';
    if (!go) continue;
    busy = true;
    const groups = [];
    if (await courage(m, 'detonate', groups)) { await goOff(c, groups); boom = true; }
    else log(`${nm(m)} does not dare to light the Demolition Charge.`, m.side);
    tray('Demolition Charge', groups, true); busy = was;
  }
  if (boom) { repairCombats(); G.ver++; refresh(); }
  return boom;
}
/* the Detonation Table. Break the Walls (the army rule): two dice, and its player picks either */
async function goOff(c, groups) {
  const two = armyOf(c) === 'AUH';
  await rollGate(null, c.side, 'Detonation Table', { text: '1 a dud · 2-5 D6 Wounds · 6 Titanic: 2D6 Wounds', n: two ? 2 : 1 });
  const r = two ? [d6(), d6()] : [d6()], name = v => v === 1 ? 'Dud' : v === 6 ? 'Titanic Explosion' : 'Explosion';
  let v = Math.max(...r);
  if (two && name(r[0]) !== name(r[1]) && !isAI(c.side)) v = +(await ask(`<h3>Break the Walls</h3><p>Choose one of the two dice on the Detonation Table.</p><div class="btnrow col">${[...r].sort((a, b) => b - a).map((k, i) => `<button data-v="${k}"${i ? '' : ' class="seal"'}>${k}: ${name(k)}</button>`).join('')}</div>`, c.side)).v;
  groups.push({ label: `Detonation Table${two ? ' (Break the Walls: either die)' : ''}`, side: c.side, dice: r, ok: v > 1, res: name(v) });
  const hit = blastHits(c);
  kill(c, v === 1 ? 'is a dud: it fizzles out' : v === 6 ? 'goes off in a titanic explosion' : 'explodes'); if (v === 1) return;
  for (const t of hit) {
    if (!t.alive) continue;
    const n = v === 6 ? [d6(), d6()] : [d6()], sum = n.reduce((a, b) => a + b, 0), cav = isCav(t), pass = passOn(t);
    groups.push({ label: `The explosion hits ${nm(t)}`, side: c.side, dice: n, ok: true, res: `${sum} Wound${sum > 1 ? 's' : ''}` });
    for (let k = 0; k < sum && t.alive; k++) await wound(t, 'rider', null, groups, { blast: 1 });
    if (pass) for (let k = 0; k < sum && t.alive && passOn(t); k++) await wound(t, 'pass', null, groups, { blast: 1 });
    if (cav) for (let k = 0; k < sum && t.alive && isCav(t) && t.mount.alive; k++) await wound(t, 'mount', null, groups, { blast: 1 });
  }
  G.ver++;
}
/* a Wound on the Charge itself: it may go off (on a 6, or a 4+ when another Charge did it); without Wounds left it breaks apart */
async function woundCharge(c, groups, opt) {
  const list = groups || [], need = opt.blast ? 4 : 6; c.w = opt.slay ? 0 : c.w - 1;
  await rollGate(null, other(c.side), 'The Charge is hit', { text: `${need}+: it goes off`, need });
  const r = d6(), ok = r >= need;
  list.push({ label: `The Demolition Charge is hit (${need}+ goes off)`, side: other(c.side), dice: [r], ok, res: ok ? 'it goes off!' : c.w > 0 ? 'nothing' : 'breaks apart' });
  if (ok) await goOff(c, list); else if (c.w <= 0) kill(c, 'breaks apart'); else log(`The Demolition Charge is damaged (${c.w} Wound${c.w > 1 ? 's' : ''} left).`, c.side);
  if (!groups) tray('Demolition Charge', list, true);
}
/* once the Combats are done, an enemy who touches it and is not in a fight may strike it. Leaving it alone is often better: whoever did nothing but Move disables it
   in the End Phase. So the NPC only strikes it when it cannot do that */
async function strikeCharges() {
  const fought = foughtIds();
  for (const c of G.models.filter(m => m.alive && isCharge(m))) for (const m of alive(other(c.side)).filter(o => !o.engine && o.on == null && baseTouch(o, c) && !engaged(o) && !o.prone && !o.fx.transfix && !o.paralysed && !o.st.knocked && !fought.has(o.id))) {
    if (!c.alive || !m.alive) continue;
    const need = woundNeed(S(m).s, S(c).d); if (!need) continue;
    const idle = !m.st.shot && !m.st.shots && !m.st.cast && !m.st.powered;
    if (isAI(m.side) ? idle : (await ask(`<h3>The Demolition Charge</h3><p>${esc(nm(m))} touches it and is not in a fight. ${idle ? 'If he leaves it alone he disables it in the End Phase, without risk. ' : ''}If he strikes it, every Wound may set it off (on a 6), and that hurts everyone within 2″.</p><div class="btnrow"><button class="seal" data-v="n">${idle ? 'Disable it' : 'Leave it alone'}</button><button data-v="y">Strike it</button></div>`, m.side)).v !== 'y') continue;
    const groups = []; m.st.struck = 1;
    for (let k = 0; k < S(m).a && c.alive && m.alive; k++) await woundRoll({ src: m, str: S(m).s, tgt: c, strike: 1, groups, label: `${nm(m)} strikes the Charge` });
    tray('Fight · the Demolition Charge', groups);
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
  if (stopBy && stopBy.alive && stopBy.side !== b.side && !flag(stopBy, 'warBeast')) { b.st.charged = 1; b.st.chargedAt = [stopBy.id]; stopBy.rot = Math.atan2(b.x - stopBy.x, b.z - stopBy.z); snapRot(stopBy); }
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
/* ================= Chariots (Rules Manual 2024, p.98-101) =================
   A Chariot is one model (flag chariot, and immovable). U.impact = [hits, Strength]. m.foot: the Hero who rides it (boardChariot).
   chariotPath works out one Chariot Charge towards a point: pivot up to 45°, straight on, and after each full 4" of Move another pivot of up to 45°.
   Without `through` it stops where it comes closest to the point; with it (an enemy was picked) it goes on past the point for its full Move. */
const wrapA = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
/* its base is longer than wide: between walls and trees it needs no more room to either side than half its width (U.wide, in mm) */
const driveHalf = c => (U(c).wide || U(c).base) / 50;
const OBSTACLES = ['wall', 'low wall', 'ledge'];
/* A Chariot stops at every wall and tree, so the straight line to a place says little. This gives a function (x, z) that tells how far it still has to drive from there, round
   the terrain, to the nearest place where goal(x, z) is true (NaN: no way there). Worked out on a grid of 1"; used by the NPC and for the default deployment. */
const driveGrid = { g: null, key: '', free: null };   // the terrain stays the same for a whole battle
function driveField(c, goal) {
  const N = HALF * 2 + 1, half = driveHalf(c), at = (i, j) => i * N + j, key = [c.r, half, WALLS.length, LOWWALLS.length, TREES.length, ROCKS.length].join();
  if (driveGrid.g !== G || driveGrid.key !== key) {
    driveGrid.g = G; driveGrid.key = key;
    driveGrid.free = Array.from({ length: N * N }, (_, k) => { const x = Math.floor(k / N) - HALF, z = k % N - HALF; return Math.max(Math.abs(x), Math.abs(z)) <= HALF - c.r && !terrainBlock(x, z, half, 1); });
  }
  const free = driveGrid.free, far = new Float32Array(N * N).fill(NaN), rings = [[]];   // rings[d]: the places d tenths of an inch away
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (free[at(i, j)] && goal(i - HALF, j - HALF)) { far[at(i, j)] = 0; rings[0].push([i, j]); }
  for (let d = 0; d < rings.length; d++) for (const [i, j] of rings[d] || []) if (far[at(i, j)] === d) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const p = i + a, q = j + b, nd = d + (a && b ? 14 : 10); if (p < 0 || q < 0 || p >= N || q >= N || !free[at(p, q)] || far[at(p, q)] <= nd) continue;
    far[at(p, q)] = nd; (rings[nd] = rings[nd] || []).push([p, q]);
  }
  return (x, z) => { let v = NaN; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const i = Math.round(x + HALF) + a, j = Math.round(z + HALF) + b, w = i < 0 || j < 0 || i >= N || j >= N ? NaN : far[at(i, j)] / 10; if (w >= 0 && !(v <= w)) v = w; } return v; };
}
function chariotPath(c, tx, tz, through) {
  const half = driveHalf(c);
  const step = .1, met = [], seen = new Set(alive().filter(o => o !== c && o.on == null && edge(o, c) <= .06).map(o => o.id)), track = [];
  let x = c.x, z = c.z, rot = c.rot, left = moveBudget(c), leg = 0, why = '', rough = 0, passed = false, dist = 0;
  const pts = [[x, z]];
  while (left > 1e-6) {
    if (leg <= 1e-6) {
      if (!passed) { const d = wrapA(Math.atan2(tx - x, tz - z) - rot); rot = wrapA(rot + Math.max(-Math.PI / 4, Math.min(Math.PI / 4, d))); }
      if (track.length) pts.push([x, z]);
      leg = 4;
    }
    const nx = x + Math.sin(rot) * step, nz = z + Math.cos(rot) * step;
    if (Math.abs(nx) > HALF - c.r || Math.abs(nz) > HALF - c.r) { why = 'edge'; break; }
    const tb = terrainBlock(nx, nz, half, 1) || terrainBlock(nx + Math.sin(rot) * (c.r - half), nz + Math.cos(rot) * (c.r - half), half, 1); if (tb) { why = tb; break; }
    const pr = (G.props || []).find(o => !o.gone && !o.carried && !FLATPROP.includes(o.kind) && Math.hypot(nx - o.x, nz - o.z) < o.r + c.r - .02); if (pr) { why = propName(pr); break; }
    const mul = costMul(c, nx, nz); if (step * mul > left + 1e-6) break;
    for (const o of alive()) if (o !== c && o.on == null && !seen.has(o.id) && !hiddenM(o) && Math.hypot(nx - o.x, nz - o.z) - o.r - c.r < .05) { seen.add(o.id); met.push({ id: o.id, x, z, rot, n: track.length, rough }); }
    x = nx; z = nz; left -= step * mul; leg -= step * mul; dist += step; if (mul > 1) rough = 1;
    if (Math.hypot(tx - x, tz - z) < .15) passed = true;
    track.push({ x, z, rot, dist, rough, d: Math.hypot(tx - x, tz - z), k: pts.length });
  }
  if (!track.length) return { x: c.x, z: c.z, rot, pts, met: [], why, rough: 0, dist: 0 };
  let end = track.length - 1;
  if (!through) { for (let i = 0; i < track.length; i++) if (track[i].d < track[end].d - 1e-6) end = i; if (end < track.length - 1) why = ''; }
  const t = track[end];
  return { x: t.x, z: t.z, rot: t.rot, pts: pts.slice(0, t.k).concat([[t.x, t.z]]), met: met.filter(h => h.n <= end + 1), why, rough: t.rough, dist: t.dist };
}
/* where a click sends it, for the picture under the mouse and for the charge itself: [x, z, through] */
const chariotAim = (model, pt) => model ? [model.x, model.z, true] : [pt.x, pt.z, false];
const canDrive = c => flag(c, 'chariot') && !c.st.moved && (!canActivate(c) || G.cur === c.id);
/* is there any way to go at all? (a Chariot must Move if it is able to) */
const chariotCanMove = c => [0, -1, 1].some(k => { const a = c.rot + k * Math.PI / 4; return chariotPath(c, c.x + Math.sin(a) * 20, c.z + Math.cos(a) * 20, true).dist >= .5; });
/* the player's click: a warning when friends or an Obstacle are in the way, and a choice when the point lies behind it */
async function chariotOrder(c, model, pt) {
  const [tx, tz, through] = chariotAim(model, pt), off = Math.abs(wrapA(Math.atan2(tx - c.x, tz - c.z) - c.rot)), p = chariotPath(c, tx, tz, through);
  const friends = p.met.map(h => G.models[h.id]).filter(o => o.side === c.side), crash = OBSTACLES.includes(p.why);
  if (off > Math.PI / 4 + .01 || friends.length || crash || p.dist < .05) {
    const v = (await ask(`<h3>${esc(nm(c).split(',')[0])}: Chariot Charge</h3>
      <p>${off > Math.PI / 4 + .01 ? 'That spot is more than 45° to the side: it can only wheel round 45° at a time. ' : ''}${friends.length ? `It drives into friends: ${[...new Set(friends.map(o => esc(nm(o))))].join(', ')} suffer${friends.length > 1 ? '' : 's'} its Impact Hits. ` : ''}${crash ? `It crashes into the ${p.why} and suffers three Strength 6 hits. ` : ''}It may also stand still and turn to face any way.</p>
      <div class="btnrow col">${p.dist < .05 ? '' : `<button class="seal" data-v="go">Drive ${fmt(p.dist)}</button>`}<button data-v="turn">Stand still and turn to face there</button><button data-v="x">Cancel</button></div>`, c.side)).v;
    if (v === 'x') return;
    if (v === 'turn') return chariotTurn(c, tx, tz);
  }
  return chariotCharge(c, tx, tz, { through });
}
/* it forgoes its Chariot Charge and pivots to face any direction */
async function chariotTurn(c, tx, tz, opt = {}) {
  const why = canActivate(c, opt.forAI); if (why) return flash(`${nm(c)}: ${why}.`);
  if (c.st.moved || !await beginActivation(c)) return;
  c.rot = Math.atan2(tx - c.x, tz - c.z); snapRot(c); c.st.moved = .001; undo.length = 0; G.ver++;
  log(`${nm(c)} stands still and turns.`, c.side); if (!U(c).powers || c.st.cast) finishActivation(c); if (!opt.quiet) afterAction();
  return true;
}
async function chariotCharge(c, tx, tz, opt = {}) {
  const no = canActivate(c, opt.forAI); if (no) return flash(`${nm(c)}: ${no}.`);
  if (c.st.moved) return flash(`${nm(c)} has already moved.`);
  if (!await beginActivation(c)) return;
  const path = chariotPath(c, tx, tz, opt.through), [n, str] = U(c).impact, groups = [], x0 = c.x, z0 = c.z;
  busy = true; undo.length = 0;
  let { x, z, rot, pts, rough } = path, stopBy = null;
  await rollGate(groups, c.side, 'Chariot Charge', { text: `${nm(c)} drives off${path.met.length ? `: ${n} Strength ${str} hits on whoever it meets` : ''}`, n: path.met.length ? n : 0 });
  for (const hit of path.met) {
    const o = G.models[hit.id]; if (!o.alive) continue;
    log(`${nm(c)} drives into ${nm(o)}.`, c.side);
    const cav = isCav(o);
    for (let i = 0; i < n && o.alive; i++) await woundRoll({ src: c, str, tgt: o, part: 'rider', noMight: 1, groups, label: `Impact S${str} → ${nm(o)}` });
    if (cav && o.alive && isCav(o)) for (let i = 0; i < n && isCav(o); i++) await woundRoll({ src: c, str, tgt: o, part: 'mount', noMight: 1, groups, label: `Impact S${str} → ${MOUNTS[o.mount.key].naam}` });
    if (o.alive) { stopBy = o; x = hit.x; z = hit.z; rot = hit.rot; rough = hit.rough; break; }
  }
  if (stopBy) {   // it stops in base contact with the survivor
    const d = Math.hypot(stopBy.x - x, stopBy.z - z) || 1, k = (c.r + stopBy.r + .01) / d, ex = stopBy.x + (x - stopBy.x) * k, ez = stopBy.z + (z - stopBy.z) * k;
    if (!terrainBlock(ex, ez, driveHalf(c), 1) && !alive().some(o => o !== c && o !== stopBy && o.on == null && Math.hypot(o.x - ex, o.z - ez) < o.r + c.r)) { x = ex; z = ez; }
    const at = path.pts.findIndex((q, i) => i && Math.hypot(q[0] - x0, q[1] - z0) > Math.hypot(x - x0, z - z0)); pts = path.pts.slice(0, at < 1 ? path.pts.length - 1 : at).concat([[x, z]]);
  }
  c.x = x; c.z = z; c.rot = rot; c.st.moved = Math.max(.001, polyLen(pts)); G.ver++; animPath(c, pts);
  const foe = stopBy && stopBy.side !== c.side && !stopBy.engine;
  if (foe) { c.st.charged = 1; c.st.chargedAt = [stopBy.id]; if (G.mv && G.mv.sub === 'heroic') c.st.hmCharge = 1; stopBy.rot = Math.atan2(c.x - stopBy.x, c.z - stopBy.z); snapRot(stopBy); }
  log(`${nm(c)} drives ${fmt(polyLen(pts))}${stopBy ? `, stopped by ${nm(stopBy)}` : path.why ? ` and stops (${path.why === 'edge' ? 'the board edge' : path.why})` : ''}.`, c.side);
  if (rough) {
    await rollGate(groups, c.side, 'Difficult Terrain', { text: `${nm(c)} suffers a Wound on a 1` });
    let r = d6(); const was = r; if (r === 1 && isHero(c)) r = await askMight(c, r, 2, 'Difficult Terrain roll');
    groups.push({ label: `Difficult Terrain: ${nm(c)} (a Wound on a 1)`, side: c.side, dice: [r], ...raised(was, r), ok: r > 1, res: r > 1 ? 'drives through' : 'a Wound' });
    if (r === 1) await wound(c, 'rider', null, groups);
  }
  if (!stopBy && OBSTACLES.includes(path.why)) for (let i = 0; i < 3 && c.alive && flag(c, 'chariot'); i++) await woundRoll({ str: 6, tgt: c, noMight: 1, groups, label: `Crashes into the ${path.why} S6 → ${nm(c)}` });
  await flushThrown(groups);
  if (groups.length) tray('Chariot Charge', groups);
  if (!U(c).powers || c.st.cast || !flag(c, 'chariot')) finishActivation(c);   // a caster may still use a power after the drive
  busy = false;
  if (!opt.quiet) afterAction();
  return true;
}
/* A wrecked Chariot leaves the Hero who rode it behind, Knocked Flying: Prone, unable to act, and a Strength 3 hit. He keeps his own Wounds */
async function chariotWrecked(t, groups) {
  const who = t.foot;
  log(`The Chariot of ${nm(t)} is wrecked.`, t.side);
  Object.assign(t, { uid: who.uid, w: who.w, wMax: who.wMax, gear: who.gear }); delete t.foot;
  sizeModel(t); refigure(t);
  t.prone = 1; t.st.knocked = 1; t.st.charged = 0; setProne(t); G.ver++;
  groups.push({ label: `${UNITS[who.uid].name} is thrown from the wreck: Knocked Flying`, side: t.side, dice: [] });
  await woundRoll({ str: 3, tgt: t, noMight: 1, groups, label: `Knocked Flying S3 → ${nm(t)}` });
}
/* Dwarven Crew: an Iron Hills Warrior who ends his Activation touching a damaged Chariot may join its crew */
const crewFor = m => m.uid !== 'iron_hills_warrior' || G.phase !== 'move' || !m.alive || m.prone || engaged(m) || m.side !== G.active ? null
  : G.cur === m.id || (m.st.act === 2 && G.lastAct === m.id && G.cur == null) || !canActivate(m) ? alive(m.side).find(o => flag(o, 'chariot') && o.w < o.wMax && touching(o, m)) || null : null;
function joinCrew(m) {
  const c = crewFor(m); if (!c) return;
  finishActivation(m); undo.length = 0; c.w++; log(`Dwarven Crew: ${nm(m)} climbs aboard; ${nm(c)} regains a Wound (${c.w}/${c.wMax}).`, m.side);
  kill(m, 'joins the crew of the Chariot'); G.ver++;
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
