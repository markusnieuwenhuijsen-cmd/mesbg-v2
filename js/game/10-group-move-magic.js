/* War Table – rules engine, part 10 of 16: moving a group, and magic. The parts share their names and load in this order (index.html). */
/* ---------- group movement ---------- */
const group = new Set();
let groupMode = false, undoGrp = null, grpSeq = 0;
const groupable = m => G && m && m.alive && mine(m.side) && (G.phase === 'deploy' || !flag(m, 'chariot')) && (G.phase === 'deploy' ? !isAI(m.side) && canDeployNow(m) : G.phase === 'move' && m.side === G.active && !m.st.moved && !m.prone && !engaged(m) && (!canActivate(m) || G.cur === m.id));
const gCen = () => { const l = groupList(); return l.length ? [l.reduce((a, m) => a + m.x, 0) / l.length, l.reduce((a, m) => a + m.z, 0) / l.length] : [0, 0]; };
const groupSide = () => { const f = [...group].map(i => G.models[i]).find(Boolean); return f && f.side; };
const groupList = () => [...group].map(i => G.models[i]).filter(groupable);
function clearGroup() { group.clear(); }
function toggleGroup(m) {
  if (!groupable(m)) return flash(`${nm(m)} cannot join a group move now.`);
  if (group.size && groupSide() !== m.side) group.clear();
  const s = selM(); if (s && groupable(s) && s.side === m.side && (!groupMode || group.size)) group.add(s.id);
  if (group.has(m.id) && group.size > 1) { group.delete(m.id); if (sel === m.id) sel = [...group][0]; }
  else { group.add(m.id); sel = m.id; }
  const n = groupList().length;
  flash(n > 1 ? `${n} models in the group. Tap the board to move them together.` : `${nm(m)} selected. Tap more models to add them.`);
  clearPrev(); refresh();
}
function selectFormation(m) {
  // every free model of this side linked to m by gaps of at most 1″
  const pool = alive(m.side).filter(groupable), set = new Set([m.id]), queue = [m];
  while (queue.length) { const a = queue.pop(); for (const b of pool) if (!set.has(b.id) && edge(a, b) <= 1.01) { set.add(b.id); queue.push(b); } }
  group.clear(); for (const id of set) group.add(id); sel = m.id;
  flash(`${set.size} models selected. Click the board to move them together; Shift+click adds or removes a model.`);
  refresh();
}
/* where each member would end, keeping the formation; members that cannot go all the way go as far as they can */
function groupPlan(dx, dz, exact) {
  const L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const mem = groupList().sort((a, b) => (b.x * ux + b.z * uz) - (a.x * ux + a.z * uz));
  const taken = [], plan = [];
  const free = (m, x, z) => !blockedAt(x, z, m, 0) || mem.includes(G.models.find(o => o.alive && o !== m && Math.hypot(x - o.x, z - o.z) < o.r + m.r - .02));
  for (const m of mem) {
    let got = null;
    for (const k of [1, .85, .7, .55, .4, .25]) {
      const x = m.x + dx * k, z = m.z + dz * k;
      if (Math.abs(x) > HALF - m.r || Math.abs(z) > HALF - m.r) continue;
      if (taken.some(t => Math.hypot(t.x - x, t.z - z) < t.r + m.r - .02)) continue;
      const bl = endBlocked(m, x, z); if (bl && !(bl === 'another model' && free(m, x, z))) continue;
      if (endTether(m, x, z)) continue;
      if (exact) { const p = findPath(m, x, z, 'move'); if (p.err || p.cost > moveBudget(m) + 1e-6) continue; }
      else { if (Math.hypot(x - m.x, z - m.z) > moveBudget(m) + 1e-6) continue; if (alive(other(m.side)).some(e => hasCZ(e) && Math.hypot(x - e.x, z - e.z) - e.r - m.r < 1)) continue; }
      got = { m, x, z, k }; break;
    }
    if (got) taken.push({ x: got.x, z: got.z, r: m.r });
    plan.push(got || { m, x: m.x, z: m.z, k: 0 });
  }
  return plan;
}
function groupDeploy(px, pz) {
  const s = selM(); if (!s || !group.has(s.id)) return;
  const mem = groupList(), [cx, cz] = gCen(), dx = px - cx, dz = pz - cz, ids = new Set(mem.map(m => m.id));
  const fits = k => mem.every((m, i) => {
    const x = m.x + dx * k, z = m.z + dz * k;
    if (!inZone(m.side, x, z, m.r) || terrainBlock(x, z, m.r)) return false;
    if (mem.some((o, j) => j < i && Math.hypot(o.x + dx * k - x, o.z + dz * k - z) < o.r + m.r - .02)) return false;
    const bl = blockedAt(x, z, m); if (!bl) return true;
    return bl === 'another model' && !G.models.some(o => o.alive && !ids.has(o.id) && Math.hypot(x - o.x, z - o.z) < o.r + m.r - .02);
  });
  const k = [1, .9, .8, .7, .6, .5, .4, .3, .2].find(fits);
  if (!k) return flash(`The group does not fit there: keep it inside your deployment zone (${zoneWords()}) and clear of terrain.`);
  const g = ++grpSeq;
  for (const m of mem) { undo.push({ deploy: 1, id: m.id, x: m.x, z: m.z, clean: 1, grp: g }); m.x += dx * k; m.z += dz * k; snap(m); }
  G.ver++;
  flash(k < 1 ? `Group placed as far as it fits (${Math.round(k * 100)}%).` : `Group of ${mem.length} placed.`);
  afterAction();
}
async function groupMove(px, pz) {
  const s = selM(); if (!s || !group.has(s.id)) return;
  undoGrp = ++grpSeq;
  const [cx, cz] = gCen(), dx = px - cx, dz = pz - cz, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const mem = groupList().sort((a, b) => (b.x * ux + b.z * uz) - (a.x * ux + a.z * uz));
  let full = 0, part = 0, none = 0;
  for (const m of mem) {
    if (!groupable(m)) { none++; continue; }
    let done = false;
    for (const k of [1, .85, .7, .55, .4, .25]) {
      const x = m.x + dx * k, z = m.z + dz * k;
      if (Math.abs(x) > HALF - m.r || Math.abs(z) > HALF - m.r || endBlocked(m, x, z) || endTether(m, x, z)) continue;
      const p = findPath(m, x, z, 'move'); if (p.err || p.cost > moveBudget(m) + 1e-6) continue;
      if (await doMove(m, x, z, false, true)) { k === 1 ? full++ : part++; done = true; }
      break;
    }
    if (!done) none++;
  }
  undoGrp = null; clearGroup(); groupMode = false;
  flash(`Group move: ${full + part} moved${part ? ` (${part} not the whole way: as far as they could)` : ''}${none ? `, ${none} could not move` : ''}.`);
  afterAction();
}
function snapTarget(s, pt) {
  if (!pt) return null;
  const gapTo = o => Math.hypot(pt.x - o.x, pt.z - o.z) - o.r - s.r;
  const e = !noMarchCharge(s) && !s.prone ? foesOf(s.side).filter(o => gapTo(o) < .9).sort((a, b) => gapTo(a) - gapTo(b))[0] : null;
  const f = canSpear(s) ? alive(s.side).filter(o => o !== s && gapTo(o) < .7 && engaged(o) && canSupport(s, o)).sort((a, b) => gapTo(a) - gapTo(b))[0] : null;
  if (f && (!e || gapTo(f) <= gapTo(e))) return { kind: 'support', o: f };
  if (e) return { kind: 'charge', o: e };
  return null;
}
/* A shooter may shoot past a friend in base contact, no bigger than he is and not in a fight (shotInfo; a gap of up to 1.5 mm counts as contact).
   That is only a pixel or two on the screen, so a click within .2" of base contact with such a friend is moved into contact. It works both ways:
   the shooter steps up behind the friend, or the friend steps in front of the shooter. The click stays as it is when the spot in contact is
   not free, is out of reach, or would cost the shooter his shot. */
function besideFriend(s, pt) {
  if (!pt || s.engine || s.on != null || s.prone || flag(s, 'warBeast') || flag(s, 'chariot')) return pt;
  const gapTo = o => Math.hypot(pt.x - o.x, pt.z - o.z) - o.r - s.r;
  const past = (a, b) => !!a.gear.missile && b.r <= a.r;   // a may shoot past b
  const o = alive(s.side).filter(o => o !== s && !o.engine && o.on == null && !hiddenM(o) && !engaged(o) && (past(s, o) || past(o, s)) && Math.abs(gapTo(o)) < .2)
    .sort((a, b) => Math.abs(gapTo(a)) - Math.abs(gapTo(b)))[0];
  if (!o || (gapTo(o) >= 0 && gapTo(o) <= .05)) return pt;
  const d = Math.hypot(pt.x - o.x, pt.z - o.z), k = (o.r + s.r + .01) / d, q = { x: o.x + (pt.x - o.x) * k, z: o.z + (pt.z - o.z) * k };
  if (Math.abs(levelAt(q.x, q.z) - levelAt(o.x, o.z)) >= .3) return pt;
  if (G.phase === 'deploy') return inZone(zoneSide(s), q.x, q.z, s.r) && !blockedAt(q.x, q.z, s) ? q : pt;
  const p = findPath(s, q.x, q.z, 'move'); if (p.err || p.cost > moveBudget(s) + 1e-6 || endTether(s, q.x, q.z)) return pt;
  const half = S(s).mv / 2 + 1e-6;
  if (s.gear.missile && MISSILES[s.gear.missile].bow && p.cost > half) { const p0 = findPath(s, pt.x, pt.z, 'move'); if (!p0.err && p0.cost <= half) return pt; }
  return q;
}
async function standUp(m, forAI) {
  if (m.paralysed) return flash(`${nm(m)} is Paralysed and cannot stand up.`);
  if (canActivate(m, forAI) && G.cur !== m.id) return flash(canActivate(m, forAI));
  if (!m.prone) return;
  if (stoicStand(m)) return flash(STOIC_WHY);
  if (m.st.stunned) return flash(`${nm(m)} cannot Move this turn.`);
  if (!await beginActivation(m)) return;
  m.prone = 0; m.st.stood = 1; setProne(m); G.ver++; log(`${nm(m)} stands up.`, m.side);
  if (m.st.moved) finishActivation(m);   // after a Crawl, standing up is all the Moving he can do (p.18)
  afterAction();
}
async function endSideActivation() {
  if (G.cur != null) finishActivation(G.models[G.cur]);
  const s = G.active;
  if (G.sides[s].broken) for (const m of alive(s)) {
    if (m.st.act || engaged(m) || m.fx.transfix || m.st.knocked || m.on != null || flag(m, 'warBeast')) continue;
    if (G.mv.sub === 'heroic' && m.st.withMe !== G.mv.hero) continue;
    await beginActivation(m); finishActivation(m);
  }
  for (const m of alive(s)) if (!m.st.act && !(G.mv.sub === 'heroic' && m.st.withMe !== G.mv.hero)) m.st.act = 2;
}
async function nextMove() {
  if (G.placeW) return flash('First place the models that are arriving.');
  if (G.scouts) return scoutsShoot();
  // Mindless Killers: a Reaver that was left standing Activates all the same, and tests
  for (const m of alive(G.active).filter(m => mindlessTest(m) && !m.st.act && !canActivate(m, true))) {
    if (!m.alive || m.st.act) continue;
    await beginActivation(m);
    if (berserkTarget(m) && !isAI(m.side)) { setSelFor(m.side, m.id); return refresh(); }
  }
  // Berserk: Beorn the Bear may not simply be left standing (or skipped) while he can charge; he must Activate and charge
  for (const m of alive(G.active).filter(m => m.st.act !== 2 && (G.cur === m.id || !canActivate(m, true)) && berserkTarget(m))) {
    if (!isAI(m.side)) { setSelFor(m.side, m.id); return flash(`${nm(m)} ${bzWhy(m)}: he can charge an enemy, so he must charge before the Move Phase goes on.`); }
    await doCharge(m, berserkTarget(m), true); finishActivation(m);
  }
  // a War Beast must Trample if it is able to
  for (const b of alive(G.active).filter(b => flag(b, 'warBeast') && !b.st.moved && b.st.act !== 2 && (G.mv.sub !== 'heroic' || b.st.withMe === G.mv.hero) && (G.cur === b.id || !canActivate(b, true)))) {
    if (!isAI(b.side)) { setSelFor(b.side, b.id); return flash(`${nm(b)} must Trample: click a spot or an enemy to point it, then it moves its full Move.`); }
    const t = window.AI && AI.trampleTo ? AI.trampleTo(b) : null, foe = alive(other(b.side)).filter(o => o.on == null).sort((a, c) => cdist(a, b) - cdist(c, b))[0];
    const p = t || foe || { x: b.x + Math.sin(b.rot), z: b.z + Math.cos(b.rot) };
    await doTrample(b, p.x, p.z, { forAI: true, quiet: true });
  }
  await npcCare();
  // and a Chariot must drive, or turn on the spot, if it can Move at all
  for (const c of alive(G.active).filter(c => flag(c, 'chariot') && !c.st.moved && c.st.act !== 2 && (G.mv.sub !== 'heroic' || c.st.withMe === G.mv.hero) && (G.cur === c.id || !canActivate(c, true)) && chariotCanMove(c))) {
    if (!isAI(c.side)) { setSelFor(c.side, c.id); return flash(`${nm(c)} must Move if it can: click where it drives to. To keep it here, click behind it and let it turn on the spot.`); }
    if (window.AI && AI.driveChariot) await AI.driveChariot(c);
  }
  await endSideActivation(); letGoMad(true);
  if (G.mv.sub === 'heroic') {
    const h = G.models[G.mv.hero];
    for (const o of alive(h.side)) if (o.st.withMe === h.id || o === h) o.st.act = 2; // the Hero and his With Me group cannot Activate again this phase
    if (G.mv.queue.length) { nextHeroicMover(); return refresh(); }
    G.mv.sub = 'normal'; G.active = G.priority; G.cur = null; await lookToTheSun(G.active); await stampedes(G.active); await aiEngines(G.active); return refresh();
  }
  if (await arrivals(G.active)) return refresh();   // a Warband came on: its models may act now, and then the next one is rolled for
  campLate(G.active);
  await mercenaryAmbush(G.active);
  if (G.active === G.priority) { G.active = other(G.priority); G.cur = null; await lookToTheSun(G.active); await stampedes(G.active); await aiEngines(G.active); return refresh(); }
  await moveGreatEye();
  await startShootPhase();
}

/* ---------- magic ---------- */
const voiceLeft = () => G.sides.evil.key === 'WH' && ['lightning', 'gale', 'thunder'].some(k => !G.sides.evil.voice[k]);
function castable(m, forAI) {
  if (!U(m).powers || G.phase !== 'move' || m.side !== G.active) return '';
  if (castDone(m)) return 'has already used a power';
  if (m.prone) return 'is Prone';
  // Rules Manual p.114: a Flying model must land to Cast, so it cannot Cast while it is above other models
  if (flag(m, 'fly') && alive().some(o => o !== m && !o.engine && Math.hypot(o.x - m.x, o.z - m.z) < m.r + o.r - .01)) return 'is above other models: it must land before it Casts';
  if (canActivate(m, forAI) && G.cur !== m.id) return canActivate(m, forAI);
  if (will(m) < 1 && !(m.uid === 'saruman' && voiceLeft())) return 'no Will left';
  if (castWill(m) < 1) return 'cannot use its last Will point (Will of Evil)';
  return 'ok';
}
async function castMenu(m) {
  if (castable(m) !== 'ok') return flash(castable(m));
  const items = U(m).powers.filter(([k]) => !castAgain(m, k)).filter(([k]) => k !== 'staffbroken' || alive(other(m.side)).some(o => o.staff));
  const voice = m.uid === 'saruman' && G.sides.evil.key === 'WH' ? [['lightning', 'Conjure Lightning'], ['gale', 'Summon Gale'], ['thunder', 'Call Thunder']].filter(([k]) => !G.sides.evil.voice[k]) : [];
  const r = await ask(`<h3>Cast – ${esc(nm(m))}</h3><p>Will: ${m.W}${m.freeW ? ` + ${m.freeW} free` : ''}${m.fx.hchannel ? ' · Heroic Channelling: the roll counts as a 6' : ''}${potency(m) ? ' · one free dice on top of the Will you spend' : ''}${maxCasts(m) > 1 ? ` · power ${(m.st.cast || 0) + 1} of ${maxCasts(m)} this turn` : ''}</p>
    <div class="choice">${items.map(([k, rng, cv]) => `<label><input type="radio" name="pw" value="${k}"> <span><b>${POWERS[k].naam}</b> · ${rng ? rng + '″' : 'self'} · ${cv}+<br><small>${esc(POWERS[k].tekst)}</small></span></label>`).join('')}
    ${voice.map(([k, n]) => `<label><input type="radio" name="pw" value="voice_${k}"> <span><b>${n}</b> · Voice of Saruman (once per game, no Will)</span></label>`).join('')}</div>
    <label class="ch">Will dice <select name="nd">${Array.from({ length: Math.max(1, castWill(m)) }, (_, i) => `<option>${i + 1}</option>`).join('')}</select></label>
    <div class="btnrow"><button class="seal" data-v="ok">Continue</button><button data-v="x">Cancel</button></div>`, m.side);
  if (r.v !== 'ok') return;
  const chosen = document.querySelector('#box input[name=pw]:checked'), key = chosen ? chosen.value : null;
  if (!key) return flash('Choose a power.');
  if (!key.startsWith('voice_') && will(m) < 1) return flash('No Will left to cast.');
  if (!await beginActivation(m)) return;
  if (key.startsWith('voice_')) return voiceStart(m, key.slice(6));
  const [, rng, cv] = items.find(([k]) => k === key), P = POWERS[key], nd = Math.min(+r.vals.nd || 1, castWill(m));
  if (P.self) return castResolve(m, key, cv, nd, m);
  G.pick = { caster: m.id, key, rng, cv, nd, friend: !!P.friend };
  refresh();
}
const DAMAGE_POWERS = ['blackdart', 'blast', 'flameburst', 'collapse', 'banish', 'chill'];   // aimed at one model and able to Wound it
/* Protection of the Valar: the enemies of the protected model cannot choose it as the target of a power or a special rule */
const warded = (t, side) => t.side !== side && G.powers.some(p => p.key === 'protection' && p.target === t.id);
function canTarget(c, key, t) {
  const P = POWERS[key], pw = U(c).powers.find(p => p[0] === key); if (!pw) return 'unknown power';
  if (P.self) return t === c ? '' : 'self only';
  if (t.ringOn && t.side !== c.side && !seesRing(c)) return 'invisible';
  { const why = castAgain(c, key, t); if (why) return why; }
  if (outOfReach(t)) return 'his mind is not his own this turn (Shattered Spirit)';
  if (warded(t, c.side)) return 'protected by the Valar';
  if (P.friend ? t.side !== c.side : t.side === c.side) return P.friend ? 'choose a friend' : 'choose an enemy';
  if (ownFriend(c.side, t) && DAMAGE_POWERS.includes(key)) return 'still a friend (Broken Mind)';
  if (P.staff && !t.staff) return 'no Staff of Power';
  if (P.spirit && !kwHas(t, 'Spirit')) return 'not a Spirit';
  if (P.cav && !isCav(t)) return 'not a Cavalry model';
  if (P.beast && !kwHas(t, 'Beast')) return 'not a Beast';
  if (key === 'collapse' && !inRuins(t)) return 'not in a ruin or among rocks';
  if (key === 'renew' && t.w >= t.wMax && !(isCav(t) && t.mount.w < MOUNTS[t.mount.key].w)) return 'has lost no Wounds';
  if ((key === 'winds' || (key === 'compel' && !t.foot)) && flag(t, 'immovable')) return 'cannot be moved (Immovable Object)';
  if (t.engine && !['blackdart', 'blast', 'flameburst', 'collapse'].includes(key)) return 'a Siege Engine ignores every power that does no damage';
  if (key === 'transfix' && flag(t, 'warBeast')) return 'a War Beast is immune to powers that stop it Activating (target its Commander instead)';
  if (edge(c, t) > pw[1]) return `out of range (${pw[1]}″)`;
  if (tooDark(c, t)) return 'too dark: more than 12″ away';   // before Saruman's Crebain: the rule is about the target, not about sight alone
  if (t !== c && !canSee(c, t) && !(c.uid === 'saruman' && alive('evil').some(k => k.uid === 'crebain' && canSee(k, t)))) return 'no line of sight';
  return '';
}
async function castResolve(m, key, cv, nd, tgt) {
  busy = true; G.pick = null;
  const groups = [], P = POWERS[key];
  let dice, ok;
  nd = Math.max(1, Math.min(nd, castWill(m))); const roll = nd + potency(m);
  if (!m.fx.hchannel) await rollGate(groups, m.side, `Casting Test: ${P.naam}`, { text: tgt && tgt !== m ? `${nm(m)} → ${nm(tgt)}` : nm(m), need: cv, n: roll });
  spendWill(m, nd);
  if (m.fx.hchannel) { m.fx.hchannel = 0; dice = [6]; ok = true; groups.push({ label: `${P.naam} – Heroic Channelling`, side: m.side, dice, ok: true, res: 'counts as 6' }); }
  else {
    dice = Array.from({ length: roll }, d6);
    if (Math.max(...dice) < cv && flag(m, 'whiteWizard') && armyOf(m) === 'MOTW') { const i = dice.indexOf(Math.min(...dice)); dice[i] = d6(); groups.push({ label: 'The White Wizard: one dice re-rolled', side: m.side, dice: [dice[i]] }); }
    let best = Math.max(...dice); const add = [];
    if (best === 6 && flag(m, 'powersOfNature')) m.st.nature = nd;
    if (best < cv) { const nb = await askMight(m, best, cv, 'Casting Test'); if (nb !== best) { const i = dice.indexOf(best); add[i] = raised(best, nb).add[0]; dice[i] = nb; best = nb; } }
    ok = best >= cv;
    groups.push({ label: `${P.naam} (${cv}+${roll > nd ? ', one dice free' : ''})`, side: m.side, dice, add, ok, res: ok ? 'cast' : 'failed' });
  }
  m.st.cast = (m.st.cast || 0) + 1; m.st.spell = { key, t: tgt ? tgt.id : null };
  if (ok) for (const u of alive().filter(u => u !== m && u.fx.arcana && edge(u, m) <= 6 && u.W < (U(u).mwf || [0, 0])[1])) { u.W++; log(`Arcana Leech: ${nm(u)} feeds on the magic and regains a Will point.`, u.side); }
  if (!ok) { m.st.nature = 0; log(`${nm(m)} tries ${P.naam}, but fails.`, m.side); tray('Magic', groups); busy = false; return afterCast(m); }
  if (P.enemy && tgt !== m) {
    const res = await resist(m, tgt, Math.max(...dice), groups, key);
    if (res) { if (m.st.nature) { m.W += m.st.nature; m.st.nature = 0; log(`${nm(m)} regains the Will through the Powers of Nature.`, m.side); } log(`${nm(tgt)} resists ${P.naam}.`, tgt.side); tray('Magic', groups); busy = false; return afterCast(m); }
    if (await steadfast(tgt, P.naam, groups)) { m.st.nature = 0; tray('Magic', groups); busy = false; return afterCast(m); }
  }
  // Rules Manual p.116: a power that targets all models in range may be Resisted by one of its targets; if it is resisted, none is affected
  if (key === 'bruinen' || key === 'naturesWrath') {
    const cands = alive(other(m.side)).filter(o => edge(o, m) <= 3), byWill = cands.slice().sort((a, b) => will(b) - will(a));
    let first = byWill[0] || null;
    if (first && cands.length > 1 && !isAI(other(m.side))) { const r = await ask(`<h3>${esc(P.naam)}</h3><p>One model of your army may Resist (if it passes, the whole Wrath has no effect). Choose which one.</p><div class="btnrow">${cands.map((o, i) => `<button ${i ? '' : 'class="seal"'} data-v="${i}">${esc(nm(o))} (${will(o)} Will)</button>`).join('')}</div>`, other(m.side)); first = cands[+r.v] || first; }
    if (first && await resist(m, first, Math.max(...dice), groups, key)) { if (m.st.nature) { m.W += m.st.nature; m.st.nature = 0; } log(`${nm(first)} resists ${P.naam}.`, first.side); tray('Magic', groups); busy = false; return afterCast(m); } }
  await applyPower(m, key, tgt, groups);
  if (m.st.nature) { m.W += m.st.nature; log(`${nm(m)} draws on the Powers of Nature and regains ${m.st.nature} Will.`, m.side); m.st.nature = 0; }
  tray('Magic', groups); busy = false;
  if (G.compel && isAI(m.side) && window.AI) { const d = AI.compelTarget(G.models[G.compel.target]); if (d) await doCompel(d.x, d.z); else G.compel = null; }
  afterCast(m);
}
function afterCast(m) { if (m.st.moved && (castDone(m) || castable(m, true) !== 'ok')) finishActivation(m); afterAction(); }
/* The Will of a Mount that is a Hero (Shadowfax, Asfaloth): Rules Manual p.75, its rider may spend it to Resist, but never to Cast */
const mountWill = m => isCav(m) && m.mount.W > 0 ? m.mount.W : 0;
/* Resist Test (Rules Manual p.114): the player says how many Will Points he spends before any dice is rolled. Free dice (Resistant to Magic,
   Fortify Spirit, Heroic Resolve: p.128) are always rolled on top of those, also with no Will at all. */
async function resist(caster, t, best, groups, key) {
  const why = [];
  if (flag(t, 'resistMagic')) why.push('Resistant to Magic');
  if (armyOf(t) === 'BF' || G.powers.some(p => p.key === 'fortify' && p.target === t.id)) why.push(armyOf(t) === 'BF' ? 'Blessing of Galadriel' : 'Fortify Spirit');   // Blessing of Galadriel counts as Fortify Spirit
  if (alive(t.side).some(o => o.fx.hresolve && edge(o, t) <= 6 && heroicFor(o, t))) why.push('Heroic Resolve');
  const free = why.length, diceTxt = n => `${n} dice`, steed = mountWill(t), left = isHero(t) ? will(t) + steed : 0;
  let paid = 0;
  if (left > 0) {
    if (isAI(t.side)) paid = window.AI ? Math.min(left, AI.resist(t, caster, key, best, free)) : 0;
    else {
      const last = flag(t, 'willOfEvil') && !steed ? left : 0;   // Will of Evil: at 0 Will he is banished
      const r = await ask(`<h3>Resist ${esc(POWERS[key].naam)}?</h3><p>${esc(nm(caster))} casts it on <b>${esc(nm(t))}</b> with a highest dice of <b>${best}</b>. One of your dice must score <b>${best} or more</b>.</p>
        ${free ? `<p><b>${diceTxt(free)} free</b> (${esc(why.join(', '))}): always rolled, costs no Will.</p>` : ''}
        <p>How many dice do you roll? Each ${free ? 'extra ' : ''}dice costs 1 Will (${left} left${t.freeW ? `, ${t.freeW} of it free this turn` : ''}${steed ? `, ${steed} of it from ${esc(MOUNTS[t.mount.key].naam)}, spent first` : ''}). You choose before you roll.</p>
        <div class="btnrow">${Array.from({ length: left + 1 }, (_, i) => `<button ${i ? '' : 'class="seal"'} data-v="${i}">${i + free ? `${diceTxt(i + free)} · ${i ? `${i} Will` : 'free'}` : 'Do not resist'}${last && i === last ? ' (banished)' : ''}</button>`).join('')}</div>`, t.side);
      paid = Math.min(left, +r.v || 0);
    }
  }
  if (!paid && !free) { if (!flag(t, 'barahir')) return false; await barahirGate(t, groups); return barahir(t, groups); }
  // who pays for each dice, so that a natural 6 gives the Will Point back to him; a Will Point that was free itself is never given back
  const payers = [];
  for (let i = 0; i < paid; i++) {
    if (mountWill(t)) { t.mount.W--; payers.push(t.mount); continue; }
    const p = familyPayer(t, 'W'); payers.push(p.freeW > 0 ? null : p); spendWill(t, 1);
  }
  if (!t.alive) return true;   // his last Will is gone (Will of Evil): nothing left for the power to affect
  const dec = caster.uid === 'saruman' && G.sides.evil.deceit === t.id ? 1 : 0;
  if (!paid) await rollGate(null, t.side, `Resist ${POWERS[key].naam}`, { text: `${nm(t)}: ${diceTxt(free)} free (${why.join(', ')})`, need: best, n: free });   // spending Will was already a click
  const dice = Array.from({ length: paid + free }, d6);
  const mod = dice.map(v => v === 6 ? 6 : Math.max(1, v - dec));
  let top = Math.max(...mod);
  dice.forEach((v, i) => { if (v === 6 && payers[i]) payers[i].W++; });
  const add = [];
  if (top < best) { const i = mod.indexOf(top), was = top; top = await askMight(t, top, best, 'Resist Test'); if (top > was) { add[i] = raised(was, top).add[0]; mod[i] = top; } }
  const ok = top >= best;
  groups.push({ label: `Resist ${nm(t)}${dec ? ' (Saruman’s Deceit -1)' : ''}`, side: t.side, dice: mod, add, ok, res: ok ? 'resisted' : 'failed' });
  if (!ok && flag(t, 'barahir')) { await barahirGate(t, groups); return barahir(t, groups); }
  return ok;
}
const barahirGate = (t, groups) => rollGate(groups, t.side, 'Ring of Barahir', { text: nm(t), need: 6 });
function barahir(t, groups) { const r = d6(); groups.push({ label: 'Ring of Barahir', side: t.side, dice: [r], ok: r === 6, res: r === 6 ? 'unaffected' : '' }); return r === 6; }
async function applyPower(m, key, t, groups) {
  const P = POWERS[key];
  if (t && t !== m) t.st.powered = 1;   // (a model affected by a power cannot disable a Siege Engine that turn)
  log(`${nm(m)} casts ${P.naam}${t !== m ? ' on ' + nm(t) : ''}.`, m.side);
  switch (key) {
    case 'blinding': G.powers.push({ caster: m.id, key, dur: 't' }); break;
    case 'terrifying': case 'dismay': G.powers.push({ caster: m.id, key, dur: 'e' }); break;
    case 'fortify': G.powers.push({ caster: m.id, key, dur: 'e', target: t.id }); break;
    case 'protection': G.powers.push({ caster: m.id, key, dur: 't', target: t.id }); break;
    case 'transfix': t.fx.transfix = 1; if (G.cur === t.id) G.cur = null; break;
    case 'strengthen': { const wMax = (U(t).mwf || [0, 0])[1]; if (t.W < wMax) t.W++; break; }   // regains a Will point spent: never above its maximum
    case 'curse': {   // a Cavalry target: the caster chooses the rider or the Mount
      const part = await riderOrMount(m, t, P.naam, () => (!(t.F > 0) && t.mount.F > 0 ? 'mount' : 'rider'));
      const v = part === 'mount' ? t.mount : t;
      if (v.F > 0) v.F--;
      break;
    }
    case 'foil': {   // one Exhaustion power the target cast ends; the caster's side picks which if there are several
      const mine = G.powers.filter(p => p.caster === t.id && p.dur === 'e');
      let pick = mine[0] || null;
      if (mine.length > 1 && !isAI(m.side)) { const r = await ask(`<h3>Foil Magic</h3><p>Which lasting power of ${esc(nm(t))} ends?</p><div class="btnrow col">${mine.map((p, i) => `<button data-v="${i}">${esc(POWERS[p.key].naam)}</button>`).join('')}</div>`, m.side); pick = mine[+r.v] || mine[0]; }
      if (pick) { G.powers = G.powers.filter(p => p !== pick); log(`The lasting power ${POWERS[pick.key].naam} is broken.`, m.side); } else log('There was no lasting power to break.', m.side);
      break;
    }
    case 'staffbroken': t.staff = 0; t.freeW = 0; log(`The staff of ${nm(t)} shatters.`, m.side); break;
    case 'flameburst': { if (flag(t, 'fireImmune')) { groups.push({ label: `${nm(t)}: immune to fire`, side: t.side, dice: [] }); break; } const cav = isCav(t); await woundRoll({ by: 'magic', src: m, str: 6, tgt: t, groups, label: 'Flameburst S6' }); if (cav && t.alive && isCav(t)) await woundRoll({ src: m, str: 6, tgt: t, part: 'mount', groups, label: 'Flameburst S6 → mount' }); break; }
    case 'blast': {
      await woundRoll({ by: 'magic', src: m, str: 5, tgt: t, groups, label: 'Sorcerous Blast S5' });
      if (t.alive) await knockOver(t, groups, m);
      if (engaged(t)) for (const o of G.models.filter(o => o.alive && o !== t && touching(o, t))) if (S(o).s <= 5) knockDown(o);
      break;
    }
    case 'fury_orc': case 'fury_uruk': case 'fury_moria': case 'fury_beast': case 'fury_spider': case 'fury_mordor': case 'fury_east': G.powers.push({ caster: m.id, key, dur: 'e' }); break;
    case 'instill': G.powers.push({ caster: m.id, key, dur: 't' }); log('Enemies within 6″ are Fearful this turn: they must pass a Courage Test to charge.', m.side); break;
    case 'collapse': await woundRoll({ by: 'magic', src: m, str: 7, tgt: t, groups, label: 'Collapse Rocks S7' }); if (t.alive) await knockOver(t, groups, m); break;
    case 'tremor': await tremorLine(m, groups); break;
    case 'bladewrath': t.fx.bladewrath = 1; break;
    case 'enchant': t.fx.enchant = 1; break;
    case 'blessing': { const f0 = t.F0 != null ? t.F0 : (U(t).mwf || [0, 0, 0])[2]; if (t.F < f0) { t.F++; log(`${nm(t)} regains a Fate point.`, m.side); } else log(`${nm(t)} has spent no Fate yet.`, m.side); break; }
    case 'fog': G.powers.push({ caster: m.id, key, dur: 'e' }); break;
    case 'vines': {   // the caster places the Vine Marker wholly within 3″ of themselves (the caster chooses the spot)
      const sp = isAI(m.side) ? vineSpotFor(m) : await askVineSpot(m);
      G.powers.push({ caster: m.id, key, dur: 't', x: sp.x, z: sp.z }); log('Vines writhe up from the ground: enemies within 3″ of them move as through Difficult Terrain.', m.side); break;
    }
    case 'winds': {
      const n = d3() + 3, L = Math.hypot(t.x - m.x, t.z - m.z) || 1, dx = (t.x - m.x) / L, dz = (t.z - m.z) / L;
      groups.push({ label: 'Call Winds: D3+3″', side: m.side, dice: [n - 3], ok: true, res: `${n}″` });
      const x0 = t.x, z0 = t.z; let go = 0;
      for (let k = 1; k <= n * 10; k++) { const x = x0 + dx * k / 10, z = z0 + dz * k / 10; if (Math.abs(x) > HALF - t.r || Math.abs(z) > HALF - t.r) break; const b = blockedAt(x, z, t); if (b) break; go = k / 10; }
      t.x = x0 + dx * go; t.z = z0 + dz * go; animPath(t, [[x0, z0], [t.x, t.z]]);
      log(`${nm(t)} is blown ${fmt(go)} back by the wind and falls.`, m.side);
      if (!t.prone) knockDown(t); break;
    }
    case 'enrage': t.fx.enrage = 1; break;
    case 'renew': {   // a Cavalry target: the caster chooses the rider or the Mount
      const part = await riderOrMount(m, t, P.naam, () => (t.w < t.wMax ? 'rider' : 'mount'));
      if (part === 'mount') { const mx = MOUNTS[t.mount.key].w; if (t.mount.w < mx) { t.mount.w++; log(`The ${MOUNTS[t.mount.key].naam} of ${nm(t)} is healed: ${t.mount.w} Wound${t.mount.w > 1 ? 's' : ''}.`, m.side); } }
      else if (t.w < t.wMax) { t.w++; log(`${nm(t)} is healed: ${t.w} Wound${t.w > 1 ? 's' : ''}.`, m.side); }
      break;
    }
    case 'naturesWrath': {
      const hit = alive(other(m.side)).filter(o => edge(o, m) <= 3);
      for (const o of hit) if (o.alive && !await steadfast(o, P.naam, groups)) await knockOver(o, groups, m);   // Cavalry: Knocked Flying
      log(hit.length ? `Nature’s Wrath throws ${hit.length} enem${hit.length === 1 ? 'y' : 'ies'} to the ground.` : 'Nature’s Wrath finds no enemy within 3″.', m.side); break;
    }
    case 'bruinen': {
      const hit = alive(other(m.side)).filter(o => edge(o, m) <= 3);
      if (!hit.length) { log('The waters rise, but no enemy stands within 3″.', m.side); break; }
      for (const o of hit) {
        if (await steadfast(o, P.naam, groups)) continue;
        const wet = AREAS.some(a => a.kind === 'water' && Math.hypot(o.x - a.x, o.z - a.z) < a.r);   // in a water feature: a Strength 8 hit instead
        await woundRoll({ by: 'magic', src: m, str: wet ? 8 : 2, tgt: o, groups, label: `Wrath of Bruinen S${wet ? 8 : 2} → ${nm(o)}`, noMight: 1 });
        if (!o.alive) continue;
        await knockOver(o, groups, m);   // Cavalry count as Knocked Flying: the rider also suffers a Strength 3 hit
      }
      log(`The Wrath of Bruinen throws down ${hit.length} enem${hit.length === 1 ? 'y' : 'ies'}.`, m.side); break;
    }
    case 'compel':
      // a Hero on a Chariot: the power takes hold of the driver, but the Chariot itself is not moved
      if (flag(t, 'chariot')) { t.st.compelled = 1; log(`${nm(t)} cannot steer the Chariot this turn.`, m.side); break; }
      G.compel = { caster: m.id, target: t.id }; if (!isAI(m.side)) flash(`Click where ${nm(t)} must go (max ${fmt(Math.ceil(S(t).mv / 2))}).`); break;
    case 'banish': { const part = await riderOrMount(m, t, P.naam, () => 'rider'); log(`${nm(t)}${part === 'mount' ? '’s ' + MOUNTS[t.mount.key].naam : ''} is struck by the power of Banishment.`, m.side); await wound(t, part, m, groups, { by: 'magic' }); break; }
    case 'chill': { const part = await riderOrMount(m, t, P.naam, () => 'rider'); log(`A deadly cold strikes ${nm(t)}${part === 'mount' ? '’s ' + MOUNTS[t.mount.key].naam : ''}.`, m.side); await wound(t, part, m, groups, { by: 'magic' }); break; }
    case 'drain': {
      // a Cavalry model tests with the rider's Courage, so a drained Mount only matters once it is on its own
      const part = await riderOrMount(m, t, P.naam, () => 'rider');
      if (part === 'mount') { t.mount.drained = (t.mount.drained || 0) + 1; log(`${nm(t)}’s ${MOUNTS[t.mount.key].naam} has its Courage drained.`, m.side); }
      else { t.drained = (t.drained || 0) + 1; log(`${nm(t)}’s Courage is drained: now ${S(t).c}+ for the rest of the battle.`, m.side); }
      break;
    }
    case 'blackdart': { const part = await riderOrMount(m, t, P.naam, () => easier(6, t)); await woundRoll({ by: 'magic', src: m, str: 6, tgt: t, part, groups, label: `Black Dart S6 → ${part === 'mount' ? MOUNTS[t.mount.key].naam : nm(t)}` }); break; }
    case 'wither': {
      const part = await riderOrMount(m, t, P.naam, () => MOUNTS[t.mount.key].s - (t.mount.withered || 0) > U(t).stats[3] - (t.withered || 0) ? 'mount' : 'rider');
      if (part === 'mount') {
        t.mount.withered = (t.mount.withered || 0) + 1; const left = MOUNTS[t.mount.key].s - t.mount.withered;
        log(`${nm(t)}’s ${MOUNTS[t.mount.key].naam} withers: Strength ${left}.`, m.side);
        if (left <= 0) { t.mount.w = 0; t.mount.alive = 0; log(`${nm(t)}’s ${MOUNTS[t.mount.key].naam} withers away and dies.`, m.side); await thrown(t, groups); }
      } else {
        t.withered = (t.withered || 0) + 1; const left = U(t).stats[3] - t.withered;
        log(`${nm(t)} withers: Strength ${left}.`, m.side);
        if (left <= 0) { if (m.side !== t.side) m.kills++; kill(t, 'withers away (Strength 0)'); }
      }
      break;
    }
    case 'aura': G.powers.push({ caster: m.id, key, dur: 'e' }); log('Aura of Command: the caster and friends within 6″ pass every Courage Test.', m.side); break;
    case 'panic': {
      if (!isCav(t)) break;
      const mk = MOUNTS[t.mount.key];
      log(`${nm(t)}’s ${mk.naam} panics and flees the battle; the rider is Knocked Flying.`, m.side);
      t.mount.alive = 0; t.mount = null; sizeModel(t); refigure(t);
      groups.push({ label: `Panic Steed: ${nm(t)}`, side: m.side, dice: [], ok: true, res: 'Knocked Flying' });
      t.prone = 1; t.st.knocked = 1; setProne(t);
      await woundRoll({ str: 3, tgt: t, groups, label: 'Knocked Flying S3' });
      break;
    }
  }
  if (t && t !== m && t.side !== m.side) t.st.hexed = 1;
  G.ver++;
}
/* powers that ask the caster to choose the rider or the Mount of a Cavalry target */
async function riderOrMount(c, t, label, pref) {
  if (!isCav(t)) return 'rider';
  if (isAI(c.side)) return pref();
  const r = await ask(`<h3>${esc(label)}</h3><p>${esc(nm(t))} is a Cavalry model: which part is the target?</p><div class="btnrow"><button class="seal" data-v="rider">The rider</button><button data-v="mount">The ${esc(MOUNTS[t.mount.key].naam)}</button></div>`, c.side);
  return r.v === 'mount' ? 'mount' : 'rider';
}
/* Writhing Vines: the caster's player clicks where the 25mm Vine Marker goes, wholly within 3″ of the caster */
function askVineSpot(c) {
  return new Promise(res => { G.vinePick = { caster: c.id, res }; refresh(); flash(`Click where the Vine Marker goes: within 3″ of ${nm(c)}.`); });
}
function clickVine(pt) {
  const c = G.models[G.vinePick.caster];
  if (Math.hypot(pt.x - c.x, pt.z - c.z) > 3) return flash('Too far: the Vine Marker must lie within 3″ of the caster.');
  const res = G.vinePick.res; G.vinePick = null; refresh(); res({ x: pt.x, z: pt.z });
}
/* the NPC's Vine Marker: 2.5″ ahead of the caster, toward the enemies nearby (the nearer ones weigh more) */
function vineSpotFor(c) {
  let dx = 0, dz = 0;
  for (const f of alive(other(c.side))) { const d = Math.hypot(f.x - c.x, f.z - c.z); if (d > 12 || d < 1e-6) continue; dx += (f.x - c.x) / d; dz += (f.z - c.z) / d; }
  const a = Math.hypot(dx, dz) > 1e-6 ? Math.atan2(dx, dz) : (c.rot || 0);
  return { x: c.x + Math.sin(a) * 2.5, z: c.z + Math.cos(a) * 2.5 };
}
function knockDown(o) {
  if (isSwarm(o)) return;
  if (flag(o, 'immovable')) { log(`${nm(o)} is an Immovable Object and stays on his feet.`, o.side); return; }
  // Unyielding Combat Stance: on a 4+ it keeps its footing (a rider is still parted from his horse, landing on his feet)
  if (flag(o, 'unyielding')) { const r = d6(); if (r >= 4) {
    if (isCav(o)) { o.mount.alive = 0; o.mount = null; sizeModel(o); refigure(o); log(`Unyielding Combat Stance (${r}): ${nm(o)} is parted from his horse but lands on his feet.`, o.side); }
    else log(`Unyielding Combat Stance (${r}): ${nm(o)} keeps his footing.`, o.side);
    G.ver++; return; }
    log(`Unyielding Combat Stance (${r}): ${nm(o)} is knocked down after all.`, o.side); }
  if (isCav(o)) { o.prone = 1; o.st.thrownDue = 1; setProne(o); log(`${nm(o)} is knocked out of the saddle (Thrown Rider roll due).`, o.side); G.ver++; return; }
  o.prone = 1; setProne(o); G.ver++;
}
async function doCompel(x, z) {
  const c = G.compel, t = G.models[c.target], p = findPath(t, x, z, c.full ? 'move' : 'charge'), half = c.full === 3 ? moveBudget(t) : c.full ? S(t).mv : Math.ceil(S(t).mv / 2);
  if (p.err) return flash('Cannot go there: ' + p.err);
  if (p.cost > half + 1e-6) return flash(`Too far: ${fmt(p.cost)} of ${fmt(half)}.`);
  if (c.full === 3) { if (await doMove(t, x, z, true, true)) { G.compel = null; refresh(); c.done(); } return; }
  if (c.full && alive(other(t.side)).some(o => hasCZ(o) && edge(o, { x, z, r: t.r }) <= 1 + 1e-6)) return flash(c.full === 2 ? 'A move into a Control Zone must be a charge.' : 'The Madrigal cannot lead it into an enemy Control Zone.');
  if (engaged(t)) { G.compel = null; return flash('A model in combat cannot be led away.'); }
  t.x = x; t.z = z; t.st.compelled = 1; if (c.full === 1) { t.st.moved = p.cost; t.st.act = 2; } if (c.full === 2) t.st.moved = p.cost || .001; G.ver++;
  animPath(t, p.pts); log(`${nm(t)} is moved by ${c.full === 2 ? 'the Temptation of Sauron' : c.full ? 'the Eldamar Madrigal' : 'Compel'}.`, G.models[c.caster].side);
  G.compel = null;
  if (c.done) { c.done(); refresh(); } else afterAction();
}
async function voiceStart(m, k) {
  const sd = G.sides.evil; m.st.cast = 1;
  if (k === 'gale') { sd.voice.gale = 1; G.fx.gale = 'good'; log('Saruman summons a gale: the enemy halves its Move this turn.', 'evil'); G.ver++; return afterCast(m); }
  if (k === 'thunder') { sd.voice.thunder = 1; G.fx.thunder = 'good'; log('Thunder rolls over the field: the enemy is Fearful this turn.', 'evil'); return afterCast(m); }
  G.lightning = { caster: m.id };
  if (isAI('evil') && window.AI) { const p = AI.lightningPoint(); if (p) return doLightning(p); G.lightning = null; sd.voice.lightning = 0; return afterCast(m); }
  flash('Choose a point at least 12″ from every friendly model.'); refresh();
}
async function doLightning(pt) {
  const m = G.models[G.lightning.caster];
  const near = alive('evil').find(o => Math.hypot(o.x - pt.x, o.z - pt.z) - o.r < 12);
  if (near) return flash(`Too close to ${nm(near)}.`);
  busy = true; G.lightning = null; G.sides.evil.voice.lightning = 1;
  const groups = [];
  log('Saruman calls down the lightning.', 'evil'); boltFx(pt);
  const struck = alive().filter(o => Math.hypot(o.x - pt.x, o.z - pt.z) - o.r <= 2);
  log(struck.length ? `The lightning strikes ${struck.length} model${struck.length > 1 ? 's' : ''} (Strength 6 hit each): ${struck.map(nm).join(', ')}.` : 'The lightning strikes nobody.', 'evil');
  for (const o of struck) {
    o.st.hexed = 1;
    await woundRoll({ by: 'magic', src: m, str: 6, tgt: o, groups, label: `Lightning → ${nm(o)}`, noMight: 1 });
    if (isCav(o) && o.alive) await woundRoll({ by: 'magic', src: m, str: 6, tgt: o, part: 'mount', groups, noMight: 1, label: `Lightning → ${MOUNTS[o.mount.key].naam}` });
  }
  if (struck.length) { const dead = struck.filter(o => !o.alive); log(`Lightning: ${dead.length ? dead.length + ' slain (' + dead.map(nm).join(', ') + ')' : 'nobody slain'}${struck.length - dead.length ? ', ' + (struck.length - dead.length) + ' survive' : ''}.`, 'evil'); }
  tray('Conjure Lightning', groups); busy = false; afterCast(m);
}
function boltFx(pt) {
  const geo = new THREE.CylinderGeometry(.08, .3, 30, 6), mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xdfeaff, transparent: true, opacity: .95 }));
  mesh.position.set(pt.x, 15, pt.z); scene.add(mesh); tween(600, k => { mesh.material.opacity = 1 - k; }, () => { scene.remove(mesh); geo.dispose(); });
}

