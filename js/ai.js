/* War Table – the NPC opponent.
   Decisions are scored with odds from the real rules; the weights below are its "temperament".
   It learns with an evolution strategy: every game it plays with slightly varied weights and
   moves its temperament towards what won. Training games against itself use mirrored variations. */
{
const E = () => window.ENGINE;
const GENES = {
  advance:   { def: 1.4, min: .9, max: 3, label: 'Aggression' },
  threat:    { def: .6, min: .2, max: 1.6, label: 'Caution' },
  cohesion:  { def: .6, min: 0, max: 2.5, label: 'Cohesion' },
  charge:    { def: 1.3, min: .8, max: 3, label: 'Love of the charge' },
  chargeMin: { def: -.25, min: -.8, max: .3, label: 'Charge threshold' },
  gang:      { def: .9, min: .4, max: 2.5, label: 'Ganging up' },
  heroTarget:{ def: 1.6, min: .5, max: 4, label: 'Hero hunting' },
  support:   { def: .9, min: 0, max: 2.5, label: 'Spear support' },
  shootHold: { def: .8, min: .2, max: 2, label: 'Archer discipline' },
  leader:    { def: .4, min: 0, max: 1.2, label: 'Staying near captains' },
  mightKeep: { def: 1.0, min: 0, max: 3, label: 'Saving Might' },
  heroicUse: { def: 1.0, min: 0, max: 2.5, label: 'Heroic actions' },
  magic:     { def: 1.1, min: 0, max: 2.5, label: 'Use of magic' },
  priority:  { def: .2, min: -1.5, max: 1.5, label: 'Wanting Priority' },
  shield:    { def: .28, min: 0, max: .7, label: 'Shielding when losing' },
  risk:      { def: .9, min: .3, max: 1.6, label: 'Fear of losses' },
  count:     { def: .5, min: 0, max: 2, label: 'Every model counts' },
  general:   { def: 4, min: 0, max: 14, label: 'Hunting the General' },
  banner:    { def: 4, min: 1, max: 10, label: 'Taking the banner' },
  tempo:     { def: 1, min: 0, max: 3, label: 'Taking the initiative' },
  goal:      { def: 1, min: .3, max: 3, label: 'Going for the objectives' }
};
const KEYS = Object.keys(GENES);
const clampW = (k, v) => Math.max(GENES[k].min, Math.min(GENES[k].max, v));
const span = k => GENES[k].max - GENES[k].min;
/* The four levels. They differ only in how well the NPC chooses: dice, rules, profiles and points are the same for all of them.
   noise: how far a judgement can be off; explore: how much its temperament varies per battle; cands: how many places it looks at for a move;
   combat: weighs a whole Combat (dice, spears, banner, who is Trapped); goals: what a model means for the Victory Points; plan: divides the army over the
   objectives; might: weighs Might points and Heroic Actions;
   line: keeps out of reach or shoulder to shoulder; order: picks the order of the Combats; drill: plays with the temperament found in practice games (DRILLED) */
const LEVELS = {
  orc: { name: 'Orc', tag: 'easy', about: 'charges what it sees and forgets the objectives', noise: 1.5, explore: 1.6, cands: .6, slack: .35, rash: 1, heed: .25 },
  nazgul: { name: 'Nazgûl', tag: 'medium', about: 'picks its fights, but makes mistakes', noise: .12, explore: 1, cands: 1 },
  sauron: { name: 'Sauron', tag: 'hard', about: 'plans for the objectives and wastes little', noise: .5, slack: .18, explore: .5, cands: 1, combat: 1, goals: 1, plan: 1, might: 1, line: 1, order: 1 },
  morgoth: { name: 'Morgoth', tag: 'nightmare', about: 'weighs everything and shows no mercy', noise: 0, explore: .3, cands: 1.4, combat: 1, goals: 1, plan: 1, might: 1, line: 1, order: 1, drill: 1 }
};
const OLD_LEVELS = { squire: 'orc', veteran: 'nazgul', warlord: 'sauron' };   // the names before there were four
const levelKey = l => LEVELS[l] ? l : OLD_LEVELS[l] || 'nazgul';
const level = () => LEVELS[brain.level] || LEVELS.nazgul;
const LSKEY = 'wartable-npc-v1';
const BRAIN_V = 2;
const fresh = () => ({ v: BRAIN_V, gen: 0, sigma: .22, w: Object.fromEntries(KEYS.map(k => [k, GENES[k].def])), vsHuman: { w: 0, l: 0, d: 0 }, selfGames: 0, rating: 1000, history: [], level: 'nazgul' });
let brain = fresh();
const upgrade = s => { const b = Object.assign(fresh(), JSON.parse(JSON.stringify(s))); if ((s.v || 1) < BRAIN_V) { b.w = fresh().w; b.v = BRAIN_V; b.sigma = .22; } for (const k of KEYS) b.w[k] = clampW(k, b.w[k] != null ? b.w[k] : GENES[k].def); b.level = levelKey(b.level); return b; };
try { const s = JSON.parse(localStorage.getItem(LSKEY)); if (s && s.w) brain = upgrade(s); } catch (e) { }
let dbRef = null;
(async () => {
  try {
    let c = window.claude;
    for (let i = 0; i < 20 && !(c && c.use); i++) { await new Promise(r => setTimeout(r, 250)); c = window.claude; }
    if (!c || !c.use) return;
    const db = await c.use('db'); if (!db) return;
    const snap = await Promise.race([db.doc('npc/brain').get(), new Promise((_, rej) => setTimeout(() => rej('timeout'), 10000))]);
    dbRef = db;
    if (snap && snap.exists) { const d = snap.data(); if (d && d.w && (d.gen || 0) >= (brain.gen || 0)) { brain = upgrade(d); try { localStorage.setItem(LSKEY, JSON.stringify(brain)); } catch (e) { } } }
    window.dispatchEvent(new Event('npc-brain'));
  } catch (e) { }
})();
let saving = false, saveAgain = false;
async function save() {
  try { localStorage.setItem(LSKEY, JSON.stringify(brain)); } catch (e) { }
  if (!dbRef) return;
  if (saving) { saveAgain = true; return; }
  saving = true;
  try { await dbRef.doc('npc/brain').set(JSON.parse(JSON.stringify(brain))); } catch (e) { }
  saving = false; if (saveAgain) { saveAgain = false; save(); }
}
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
/* the temperament that came out of 614 practice games of the NPC against itself (every weight a little up or down in each pair), checked in 200 fresh ones:
   52% ±3 against the defaults, 68% ±6 in Reconnoitre */
const DRILLED = { leader: .65, mightKeep: 1.55, cohesion: 1, advance: 1.15, general: 2.8, chargeMin: -.4, heroTarget: 1.25, banner: 5, magic: 1.3 };
/* what this level starts a battle with. A drilled level keeps close to what practice taught it; what it learns from its own battles shifts that only a little */
function temper(k) {
  if (!level().drill) return brain.w[k];
  const own = Math.max(-.12, Math.min(.12, (brain.w[k] - GENES[k].def) / span(k))) * span(k);
  return clampW(k, (DRILLED[k] != null ? DRILLED[k] : GENES[k].def) + own);
}
let play = {}; // per side: { w, eps, scale }
let training = false;
const W = (side, k) => play[side] ? play[side].w[k] : training ? brain.w[k] : temper(k);
/* a skill of the level the NPC plays at (LEVELS) */
const skill = k => level()[k];

/* ---------- odds ---------- */
function pW(s, d, mod = 0) { const n = E().woundNeed(s, d), p = k => Math.min(6, 7 - k + mod) / 6; if (!n) return 0; return n.length > 1 ? p(6) * p(n[1]) : p(n[0]); }
function duelWin(a, fa, b, fb) {
  if (a <= 0) return 0; if (b <= 0) return 1;
  let p = 0;
  for (let k = 1; k <= 6; k++) { const pa = (k / 6) ** a - ((k - 1) / 6) ** a, less = ((k - 1) / 6) ** b, eq = (k / 6) ** b - less; p += pa * (less + eq * (fa > fb ? 1 : fa < fb ? 0 : .5)); }
  return p;
}
const P2D6 = t => { let n = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b >= t) n++; return n / 36; };
/* chance that 2D6 is below n (a failed test needing n+) */
function P2D6Fail(n) { return 1 - P2D6(n); }
function courageOdds(m) { const x = E(); if (x.courageAuto(m, 'terror')) return 1; const need = x.S(m).c - x.courageBonus(m, 'terror') - (x.isHero(m) ? Math.min(2, x.will(m)) : 0); return P2D6(need); }
/* what an explosion of a Demolition Charge at (px, pz) is worth: the enemies it hurts less the friends. A model falls when the D6 (nearly always one of 2-6) reaches its Wounds and Fate */
function blastValue(c, side, px = c.x, pz = c.z) {
  const x = E();
  return x.blastHits(c, px, pz).reduce((s, t) => s + (t.side === side ? -1 : 1) * value(t, side) * Math.max(.08, Math.min(1, (7 - t.w - t.F * .5) / 6)), 0) * .9;
}
function value(m, side) { return skill('goals') ? goalValue(m, side) : pointsValue(m, side); }
function pointsValue(m, side) {
  const x = E(), u = x.U(m);
  // a War Beast, a Siege Engine and their crew are worth what their entry costs
  let pts = u.pts;
  if (m.cmd != null && u.val) pts = u.val;   // Bofur's Troll Brute: Bofur has points of his own
  else if (m.cmd != null && x.G.models[m.cmd]) pts = x.U(x.G.models[m.cmd]).pts;
  else if (m.gun) pts = m.gun;   // a Windlance that a Hero brought as an option
  else if (m.engine && m.vet != null && x.G.models[m.vet]) pts = x.U(x.G.models[m.vet]).pts;
  else if (!pts && m.siegeOf != null) pts = 6;
  else if (!pts && u.val) pts = u.val;   // a Demolition Team and its Charge, the Heralds and the Vault Warden Team: their points are in the entry they come with
  let v = pts / 8 + (x.isCav(m) ? 1.4 : 0);
  const own = m.side === side;
  if (u.hero && !own) v *= W(side, 'heroTarget');
  if (m.general) v *= own ? 1.25 : 1.4;
  if (m.gear.banner) v += 2.5;
  return v;
}
/* What slaying (or losing) this model means for winning the battle: its points, the models that are left until an army is Broken, and the Victory Points
   for the General, the Heroes and the last banner */
let goalMemo = { key: '' };
function goals() {
  const x = E(), G = x.G, key = G.gid + '|' + G.turn + '|' + G.ver; if (goalMemo.key === key) return goalMemo;
  const g = { key };
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s], left = Math.max(1, sd.start * .5 - x.casualties(s));
    g[s] = { left, broken: sd.broken || x.casualties(s) > sd.start * .5, banners: x.alive(s).filter(m => m.gear.banner).length };
  }
  return (goalMemo = g);
}
function goalValue(m, side) {
  const x = E(), u = x.U(m), g = goals()[m.side], own = m.side === side, scen = x.G.scen;
  let pts = u.pts;
  if (m.cmd != null && u.val) pts = u.val;
  else if (m.cmd != null && x.G.models[m.cmd]) pts = x.U(x.G.models[m.cmd]).pts;
  else if (m.gun) pts = m.gun;
  else if (m.engine && m.vet != null && x.G.models[m.vet]) pts = x.U(x.G.models[m.vet]).pts;
  else if (!pts && m.siegeOf != null) pts = 6;
  else if (!pts && u.val) pts = u.val;
  let v = pts / 8 + (x.isCav(m) ? 1.4 : 0);
  if (u.hero && !own) v *= W(side, 'heroTarget') / 1.3;
  if (!m.engine) v += W(side, 'count') * (g.broken ? .8 : g.left <= 4 ? 1.6 : 1);
  if (m.general) v += W(side, 'general') * (scen === 'to_the_death' || scen === 'clash_moonlight' ? 1 : .6);
  else if (u.hero && (scen === 'to_the_death' || scen === 'clash_moonlight')) v += 1;
  if (scen === 'lords_of_battle') v += .3 * (m.w + (m.F || 0));   // every Wound and Fate point goes on the Wound Tally
  if (x.artsOf(m).length) v += own ? 2 : 4;
  if (m.gear.banner) v += g.banners > 1 ? 2 : W(side, 'banner');
  return v;
}
function attacksOf(m, charging, foes) {
  const x = E(); let a = x.S(m).a;
  if (x.U(m).melee.type === 'gimli') a = 3;
  if (charging && x.isCav(m) && (foes.every(o => !x.isCav(o)) || x.armyOf(m) === 'WI')) a++;
  if (charging && (x.flag(m, 'monstrousCharge') || x.flag(m, 'chariot'))) a++;
  return a;
}
function strengthOf(m) { const x = E(); if (x.flag(m, 'gauntlets')) return 10; let s = x.S(m).s; if (x.U(m).melee.glamdring) s++; if (m.gear.sting) s++; return x.onElk(m) && (m.st.majestic || x.G.phase === 'move') ? Math.max(5, s) : s; }
function defOf(m) { const x = E(); return x.S(m).d + (m.fx.shieldwall ? 1 : 0); }

/* ---------- what a Combat is worth ---------- */
/* chance that lam expected Wounds slay t (Poisson; Fate saves some) */
function slayP(t, lam) { lam *= t.F > 0 ? .6 : 1; let p = 0, q = Math.exp(-lam); for (let i = 0; i < Math.max(1, t.w); i++) { p += q; q *= lam / (i + 1); } return 1 - p; }
/* the value that the Strikes of `men` are expected to take from `foes`; twice: ids of foes that would be Trapped or Prone */
function strikesWorth(men, foes, side, charging, twice, extra = 0) {
  const x = E(), hits = t => men.reduce((s, o) => s + attacksOf(o, charging(o), foes) * pW(strengthOf(o), x.partD(t, 'rider')), extra * pW(Math.max(3, ...men.map(o => x.S(o).s).slice(0, 1)), x.partD(t, 'rider'))) * (twice.has(t.id) ? 2 : 1);
  const left = foes.map(t => ({ t, lam: hits(t), v: value(t, side) })); let share = 1, sum = 0;
  while (left.length && share > .05) {
    let k = 0, best = -1; left.forEach((l, i) => { const g = slayP(l.t, l.lam * share) * l.v; if (g > best) { best = g; k = i; } });
    const l = left.splice(k, 1)[0], lam = l.lam * share, p = slayP(l.t, lam), need = l.t.w + (l.t.F > 0 ? .7 : 0);
    sum += p * l.v + (l.t.w > 1 ? (1 - p) * Math.min(1, lam / l.t.w) * l.v * .4 : 0);
    share *= Math.max(0, 1 - need / Math.max(need, lam));
  }
  return sum;
}
const bannerNear = (men, side) => { const x = E(), bs = x.alive(side).filter(b => b.gear.banner && !b.prone); return bs.some(b => men.some(o => o === b || x.edge(b, o) <= 3)); };
/* dice a side throws in a Duel, in "dice worth": a banner and Might count as part of one */
function duelDice(men, foes, side, charging, sup) {
  const x = E(); let a = sup;
  for (const o of men) a += attacksOf(o, charging(o), foes) * (x.mType(o) === '2h' || o.gear.twoH ? .7 : 1);
  if (bannerNear(men, side)) a += .6;
  for (const o of men) if (x.isHero(o) && x.might(o) > 0) { a += .5 * Math.min(2, x.might(o)); break; }
  return a;
}
/* expected gain less expected loss of one Combat, seen from `side`. o: sup, foeSup (Supporting dice), charged(m), trap (Set of foes Trapped when they lose), ourTrap */
function combatWorth(side, ours, theirs, o = {}) {
  const x = E(), foe = x.other(side), ch = o.charged || (m => !!m.st.charged), none = new Set();
  const a = duelDice(ours, theirs, side, ch, o.sup || 0), b = duelDice(theirs, ours, foe, ch, o.foeSup || 0);
  const p = duelWin(a, fightOf(ours, theirs), b, fightOf(theirs, ours));
  const gain = strikesWorth(ours, theirs, side, ch, o.trap || none, o.sup || 0), loss = strikesWorth(theirs, ours, side, ch, o.ourTrap || none, o.foeSup || 0);
  return { p, gain, loss, v: W(side, 'charge') / 1.3 * p * gain - W(side, 'risk') / .9 * (1 - p) * loss };
}
/* spears and pikes that stand ready behind these models, or can still come: `now` counts only those that already touch */
function spearsFor(men, side, now) {
  const x = E(); let n = 0;
  for (const m of men) { const s = x.alive(side).filter(o => o !== m && !men.includes(o) && x.canSpear(o) && !x.engaged(o) && !o.prone && o.r >= m.r - .01); if (s.some(o => x.edge(o, m) <= .1)) n += 1; else if (!now && s.some(o => !o.st.moved && o.st.act !== 2 && x.edge(o, m) <= x.S(o).mv * .8)) n += .6; }
  return n;
}

/* ---------- charges ---------- */
/* is e Trapped when it loses against these men, with m standing at the spot? */
function trapsAt(m, spot, e, ours) {
  const x = E(), keep = [m.x, m.z]; m.x = spot.x; m.z = spot.z;
  try { return !!x.wouldBeTrapped(e, { [m.side]: ours.map(o => o.id), [e.side]: [e.id] }); } finally { m.x = keep[0]; m.z = keep[1]; }
}
function chargeWorth(m, e, side, spot) {
  const x = E(), G = x.G, foe = x.other(side);
  const friends = x.alive(side).filter(o => o !== m && x.touching(o, e)), ours = [m, ...friends];
  const theirs = [e, ...((!friends.length && spot && spot.also) || []).filter(o => !x.alive(side).some(f => x.touching(f, o)))];
  const wall = !!(spot && (spot.over || x.doorOf(e, m)));
  const ch = o => o === m || !!o.st.charged;
  const trap = new Set(theirs.filter(o => o.prone).map(o => o.id));
  const knock = !wall && ((x.isCav(m) && ours.every(o => o === m || x.isCav(o)) && theirs.every(o => !x.isCav(o))) || (x.feral(m) && theirs.every(o => !x.isCav(o))) || x.flag(m, 'monstrousCharge'));
  if (knock) for (const o of theirs) if (!x.isMonster(o) && x.S(o).s < ((x.isCav(m) || x.feral(m)) && !x.flag(m, 'monstrousCharge') ? 6 : x.S(m).s)) trap.add(o.id);
  if (spot && spot.best) { if (!wall && friends.length) trap.add(e.id); }
  else if (!wall && !trap.has(e.id) && spot && (friends.length || x.alive().some(o => o !== e && o !== m && x.edge(o, e) < 1))) if (trapsAt(m, spot, e, ours)) trap.add(e.id);
  let sup = spearsFor([m], side), foeSup = spearsFor(theirs, foe, G.priority !== side || G.phase !== 'move');
  // whoever still has to move can join: theirs only when we move first, ours always
  const reach = (o, t) => !x.engaged(o) && !o.prone && !x.U(o).powers && x.edge(o, t) <= x.S(o).mv * .9, first = G.phase === 'move' && G.priority === side;
  const pals = G.phase === 'move' ? x.alive(side).filter(o => !ours.includes(o) && !o.st.moved && o.st.act !== 2 && !o.gear.missile && reach(o, e)) : [];
  const foes = first ? x.alive(foe).filter(o => !theirs.includes(o) && reach(o, m)) : [];
  const more = l => l.map(o => x.S(o).a * .45).sort((p, q) => q - p).slice(0, 2).reduce((s, a) => s + a, 0);
  sup += Math.min(more(pals), 1.5) * .7; foeSup += more(foes);
  const after = combatWorth(side, ours, theirs, { sup, foeSup, charged: ch, trap });
  let v = after.v; if (wall) v -= after.p * after.gain * .5;
  if (friends.length) v -= combatWorth(side, friends, [e], { sup: spearsFor(friends, side), foeSup, charged: ch }).v;
  v += W(side, 'tempo') * .5;   // whoever charges picks the fight, and the enemy it holds charges nobody
  if (first) for (const o of theirs) if (!x.engaged(o)) v += W(side, 'tempo') * .12 * attacksOf(o, true, [m]) * Math.max(1, x.S(o).f - 2) / 2;
  v += W(side, 'threat') * Math.max(0, standingThreat(m, side)) * .3;
  return v;
}
/* the best Fight of `men` against `foes`; a Bat Swarm among those halves it (Blinding Swarm). Good enough for a choice: the Duel itself uses topF */
const fightOf = (men, foes) => { const x = E(), f = Math.max(0, ...men.map(o => x.S(o).f)); return foes.some(b => x.flag(b, 'blindingSwarm')) ? Math.ceil(f / 2) : f; };
/* Strafing Attack (Wraiths on Wings): what one hit on e is worth */
const strafeValue = (e, side) => { const x = E(); return pW(5, x.partD(e, 'rider')) * value(e, side) / Math.max(1, e.w + e.F * .5) + (e.prone ? 0 : .5); };
function chargeValue(m, e, side, spot) {
  const x = E(), G = x.G;
  const ours = [m, ...x.alive(side).filter(o => o !== m && x.touching(o, e))];
  const theirs = [e];
  let aDice = ours.reduce((s, o) => s + attacksOf(o, o === m, theirs), 0);
  let bDice = x.S(e).a;
  // enemies that can still join the fight after us
  if (G.priority === side && G.phase === 'move') {
    const joiners = x.alive(e.side).filter(o => o !== e && !x.engaged(o) && x.edge(o, e) <= x.S(o).mv + 1).slice(0, 2);
    bDice += joiners.reduce((s, o) => s + x.S(o).a * .6, 0);
  }
  const fa = fightOf(ours, theirs), fb = fightOf(theirs, ours);
  const pWin = duelWin(aDice, fa, Math.round(bDice), fb);
  const wall = !!(spot && (spot.over || x.doorOf(e, m)));   // a defended position: every Strike needs a 4+ first, and no bonus for the charge
  const knocked = !wall && ((x.isCav(m) || x.feral(m)) && !x.isCav(e) && x.S(e).s < 6) || (x.flag(m, 'monstrousCharge') && x.S(e).s < x.S(m).s);
  const strikes = ours.reduce((s, o) => s + attacksOf(o, o === m, theirs) * pW(strengthOf(o), x.partD(e, 'rider')), 0) * (knocked ? 2 : 1);
  const kill = Math.min(1, strikes * (wall ? .5 : 1) / Math.max(1, e.w + e.F * .5));
  const loss = (1 - pWin) * x.S(e).a * pW(strengthOf(e), defOf(m));
  let v = W(side, 'charge') * pWin * kill * value(e, side) - W(side, 'risk') * loss * value(m, side) / Math.max(1, m.w + m.F * .5);
  if (ours.length > 1) v += W(side, 'gang') * .4;
  v += W(side, 'advance') * .4;
  // charging also takes the initiative away: being charged where we stand would be worse
  v += W(side, 'threat') * Math.max(0, standingThreat(m, side)) * .3;
  if (skill('combat')) v = chargeWorth(m, e, side, spot);
  if (skill('plan')) {
    const t = taskOf(m, side); if (t) v += taskCharge(t, m, e, side, spot);
    // an enemy that is about to score: one near an objective, at our supplies or on its way to our edge
    const foe = x.other(side), w = W(side, 'goal');
    if (G.scen === 'reconnoitre' && toExit(e, foe) <= 2.5 * x.S(e).mv) v += 1.6 * w;
    else if (G.scen === 'destroy_supplies' && G.obj.some(o => !o.gone && o.side === side && within(o, e, e.x, e.z, 4))) v += 1.6 * w;
    else if ((['domination', 'stake_claim', 'clash_moonlight'].includes(G.scen) && G.obj.some(o => within(o, e, e.x, e.z, 3))) || (G.scen === 'hold_ground' && within(G.obj[0], e, e.x, e.z, x.objRange()))) v += .6 * w;
    else if (x.scenOf().arts) { if (x.artsOf(e).length) v += 3 * w; else if (G.obj.some(o => !o.gone && o.carrier == null && within(o, e, e.x, e.z, .5))) v += 1 * w; }
    else if (G.scen === 'capture_control' && G.obj.some(o => within(o, e, e.x, e.z, .5))) v += .8 * w;
    else if (G.scen === 'storm_camp' && x.inCamp(side, e.x, e.z, -e.r)) v += .8 * w;
    else if (G.scen === 'lead_from_the_front' && x.isHero(e) && G.obj.some(o => within(o, e, e.x, e.z, 3))) v += 1 * w;
  }
  if (x.U(m).powers && !battleMage(m)) v -= 1.2 * W(side, 'magic');
  if (spot && !x.skipsTests(m) && x.crossings(m, spot.pts).length) v *= .45;   // a Jump or Climb Test: most rolls leave him short of the enemy
  if (spot && spot.tread) v -= spot.tread.reduce((t, o) => t + pW(3, x.S(o).d) * value(o, side) / Math.max(1, o.w), 0);   // Relentless Advance: friends it would hurt
  if (x.fullForce(m) && G.phase === 'move') v += pW(5, x.partD(e, 'rider')) * value(e, side) / Math.max(1, e.w + e.F * .5) * .6;   // Full Force Charge
  if (x.terrorOf(e, m)) v *= courageOdds(m);
  if (G.fx.thunder === side || x.flag(m, 'fearful')) v *= courageOdds(m);
  if (x.flag(m, 'holdBack')) v -= 1.5;   // no fighters: the Master of Lake-town, Alfrid, Sigrid and Tilda
  if (e.greedBearer === m.id) v += .4 + W(side, 'charge') * value(e, side) * (1 - P2D6(x.S(e).c - Math.min(4, x.will(e) + x.might(e))));   // Price of Greed
  return v;
}
function standingThreat(m, side) {
  const x = E(); let t = 0;
  for (const e of x.foesOf(side)) {
    if (x.engaged(e) || x.edge(m, e) > x.S(e).mv + 1) continue;
    t += duelWin(attacksOf(e, true, [m]), x.S(e).f, x.S(m).a, x.S(m).f) * attacksOf(e, true, [m]) * pW(strengthOf(e), defOf(m)) * (x.isCav(e) && !x.isCav(m) ? 2 : 1);
  }
  return t * value(m, side) / Math.max(1, m.w);
}
/* The best Charge of each of these models, worked out lazily: the route to an enemy is what takes time, so every pair first gets a value as if nothing
   stood in the way and the enemy would be Trapped, and only the pairs that could still win are looked at for real. Returns the best one, or null */
function pickCharge(men, side, floor = -Infinity) {
  const x = E(), list = []; let best = null;
  for (const m of men) {
    if (dawdles(m) || runner(m, side) || x.stoicStand(m) || x.noMarchCharge(m) || m.prone || x.justCame(m) || m.noCharge === x.G.turn) continue;
    const bud = x.moveBudget(m) + .2;
    for (const e of x.foesOf(side)) {
      if (e.engine || e.on != null || e.traitor || x.edge(m, e) > bud) continue;
      const nz = noise(side) * .3; list.push({ m, e, nz, top: chargeValue(m, e, side, { x: e.x, z: e.z, pts: [[m.x, m.z], [m.x, m.z]], best: 1 }) + nz + .02 });
    }
  }
  list.sort((a, b) => b.top - a.top);
  for (const c of list) {
    if (c.top <= (best ? best.v : floor)) break;
    const { m, e } = c; if (!x.canSee(m, e)) continue;
    const spot = x.chargeSpot(m, e); if (!spot || x.endTether(m, spot.x, spot.z)) continue;
    let v = chargeValue(m, e, side, spot) + c.nz, pref = null;
    const pals = x.alive(side).filter(o => o !== m && x.touching(o, e));
    if (pals.length) {   // with a friend in the fight already: the far side of the enemy, where it leaves him nowhere to go
      const cx = pals.reduce((s, o) => s + o.x, 0) / pals.length, cz = pals.reduce((s, o) => s + o.z, 0) / pals.length, L = Math.hypot(e.x - cx, e.z - cz) || 1;
      const far = { x: e.x + (e.x - cx) / L * (e.r + m.r), z: e.z + (e.z - cz) / L * (e.r + m.r) }, s2 = x.chargeSpot(m, e, far);
      if (s2 && !x.endTether(m, s2.x, s2.z)) { const v2 = chargeValue(m, e, side, s2) + c.nz + .02; if (v2 > v) { v = v2; pref = far; } }
    }
    if (v > floor && (!best || v > best.v)) best = { m, e, v, pref };
  }
  return best;
}
function bestCharge(m, side) {
  if (skill('combat')) return pickCharge([m], side);
  const x = E(); let best = null;
  if (dawdles(m) || runner(m, side) || x.stoicStand(m) || x.noMarchCharge(m) || m.prone || x.justCame(m) || m.noCharge === x.G.turn) return null;
  for (const e of x.foesOf(side)) {
    if (x.edge(m, e) > x.moveBudget(m) + .2) continue;
    if (!x.canSee(m, e)) continue;
    const spot = x.chargeSpot(m, e); if (!spot) continue;
    if (x.endTether(m, spot.x, spot.z)) continue;
    let v = chargeValue(m, e, side, spot) + noise(side) * .3; if (skill('rash') && v > -4) v = 1.5 + v * .15 - x.edge(m, e) * .1;   // the nearest one, whatever the odds
    if (!best || v > best.v) best = { e, v };
  }
  return best;
}
function noise(side) { const lv = level(); return training ? gauss() * .08 : gauss() * lv.noise; }


/* a lower level does not keep all its men in hand: each turn some of them (`slack`, a share) see no Charge and stay where they are. The same men for the whole turn */
function dawdles(m) {
  const p = skill('slack'); if (!p || training) return false; const G = E().G, key = G.gid + ':' + G.turn + ':' + m.id; let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296 < p;
}
/* ---------- scenario objectives ---------- */
/* Reconnoitre: how far this model still is from the edge by which it escapes; one that can be there in two Moves runs on and starts no fight */
const toExit = (m, side, z = m.z) => { const x = E(); return Math.max(0, x.HALF - m.r + x.edgeSg(side) * z); };
const runner = (m, side) => { const t = skill('plan') && plan(side)[m.id]; return !!(t && t.exit && toExit(m, side) <= 3 * E().S(m).mv) || nearExit(m, side) || (E().artsOf(m).length > 0 && hides(side)); };
/* a bearer keeps out of the fighting. In Treasure Hoard only an army that is ahead can go on doing that: otherwise two armies of bearers would wait for each other for ever */
const hides = side => { const x = E(); return x.G.scen !== 'treasure_hoard' || x.G.turn < 6 || x.artsHeld(side) > x.artsHeld(x.other(side)); };
const nearExit = (m, side) => (E().G.scen === 'reconnoitre' || (E().G.scen === 'seize_prizes' && E().artsOf(m).length > 0)) && !m.engine && toExit(m, side) <= 2 * E().S(m).mv;
const OPTS = (a, b) => !a ? 0 : !b ? 3 : a >= 2 * b ? 2 : a > b ? 1 : 0;
const FORT = (a, b) => a <= b ? 0 : b ? 1 : 2;   // Stake a Claim: the Fortification Points for one objective in one turn
const within = (o, q, px, pz, d) => Math.hypot(px - o.x, pz - o.z) - q.r - o.r <= d;
function onEnemySupply(m, side) { const G = E().G; return G.scen === 'destroy_supplies' && (G.obj || []).some(o => !o.gone && o.side !== side && within(o, m, m.x, m.z, .12)); }
function objValue(m, x0, z0, side) { const h = skill('heed'); return objWorth(m, x0, z0, side) * (h == null ? 1 : h); }   // heed: how much a level cares about the objectives
function objWorth(m, x0, z0, side) {
  const x = E(), G = x.G; if (G.scen === 'reconnoitre') return (48 - toExit(m, side, z0)) * (x.engaged(m) ? 0 : .13);   // every inch towards the enemy's edge
  const zoned = G.scen === 'command_battlefield' || G.scen === 'storm_camp'; if (!zoned && (!G.obj || !G.obj.length)) return 0;
  const e = x.other(side), fr = x.alive(side).filter(q => q !== m), en = x.alive(e);
  let v = 0;
  if (G.scen === 'domination' || G.scen === 'stake_claim' || G.scen === 'clash_moonlight') {
    let pull = 0; const pts = G.scen === 'stake_claim' ? FORT : G.scen === 'clash_moonlight' ? (a, b) => x.clashPoints(a, b) * .5 : OPTS;
    for (const o of G.obj) {
      const f = fr.filter(q => within(o, q, q.x, q.z, 3)).reduce((a, q) => a + x.dominance(q), 0), n = en.filter(q => within(o, q, q.x, q.z, 3)).reduce((a, q) => a + x.dominance(q), 0), me = x.dominance(m);
      const gain = (pts(f + me, n) - pts(n, f + me)) - (pts(f, n) - pts(n, f));
      if (within(o, m, x0, z0, 3)) v += gain * 1.7 + .12;
      else if (gain > 0) pull = Math.max(pull, gain * 1.3 * Math.max(0, 1 - (Math.hypot(x0 - o.x, z0 - o.z) - 3) / 28));
    }
    v += pull;
  } else if (G.scen === 'hold_ground') {   // more, twice or three times as many near the centre: 4, 8 or 12 points
    const o = G.obj[0], R = x.objRange(), n3 = (a, b) => !a ? 0 : a >= 3 * b ? 3 : a >= 2 * b ? 2 : a > b ? 1 : 0, sum = l => l.filter(q => within(o, q, q.x, q.z, R)).reduce((a, q) => a + x.dominance(q), 0);
    const f = sum(fr), n = sum(en), me = x.dominance(m), gain = n3(f + me, n) - n3(n, f + me) - n3(f, n) + n3(n, f), d = Math.hypot(x0 - o.x, z0 - o.z) - m.r - o.r;
    v += d <= R ? 1 + gain * 1.6 : 1.4 * Math.max(0, 1 - (d - R) / 30);
  } else if (G.scen === 'lead_from_the_front') {   // only Heroes count: alone 4 points, a higher Heroic Tier than theirs 2
    const hero = x.isHero(m) && x.dominance(m) > 0, rank = q => x.tierRank(q), pts = (a, b) => !a.length ? 0 : !b.length ? 4 : Math.max(...a.map(rank)) > Math.max(...b.map(rank)) ? 2 : 0;
    let pull = 0;
    for (const o of G.obj) {
      const near = l => l.filter(q => x.isHero(q) && x.dominance(q) > 0 && within(o, q, q.x, q.z, 3)), f = near(fr), n = near(en), d = Math.hypot(x0 - o.x, z0 - o.z) - m.r - o.r;
      if (!hero) { if (f.length || n.length) pull = Math.max(pull, .5 * Math.max(0, 1 - Math.max(0, d - 3) / 24)); continue; }   // warriors guard a Hero who holds one, or go for theirs
      const gain = pts(f.concat(m), n) - pts(n, f.concat(m)) - pts(f, n) + pts(n, f);
      if (d <= 3) v += gain * .7 + .1;
      else if (gain > 0) {   // each Hero his own objective: one that a friend is nearer to is worth less
        const mine = fr.some(q => x.isHero(q) && Math.hypot(q.x - o.x, q.z - o.z) < Math.hypot(m.x - o.x, m.z - o.z)) ? .35 : 1;
        pull = Math.max(pull, gain * .6 * mine * Math.max(0, 1 - (d - 3) / 34));
      }
    }
    v += pull;
  } else if (G.scen === 'command_battlefield') {   // each quarter: more, twice as many or alone; within 12″ of the centre nobody counts
    const f = x.quarterMen(side).slice(), n = x.quarterMen(e), was = x.quarterAt(m.x, m.z, m.r), me = x.dominance(m), q0 = x.quarterAt(x0, z0, m.r); if (was >= 0) f[was] -= me;
    const gain = q => (OPTS(f[q] + me, n[q]) - OPTS(n[q], f[q] + me)) - (OPTS(f[q], n[q]) - OPTS(n[q], f[q]));
    if (q0 >= 0) v += gain(q0) * 1.4 + .3;
    let pull = 0; for (let q = 0; q < 4; q++) if (q !== q0) { const g = gain(q); if (g > 0) pull = Math.max(pull, g * .9 * Math.max(0, 1 - Math.hypot(x0 - (q % 2 ? 11 : -11), z0 - (q > 1 ? 11 : -11)) / 36)); }
    v += pull;
  } else if (G.scen === 'storm_camp') {   // the enemy's camp: more men in it than he has, and 1 point for each of the first five
    const them = x.headCount(x.inCampOf(e, e)), us = x.headCount(x.inCampOf(e, side).filter(q => q !== m)), [cx, cz] = G.camp[e], d = Math.max(0, Math.hypot(x0 - cx * x.HALF, z0 - cz * x.HALF) + m.r - 18);
    const last = G.turn >= 4 ? 1 : .6;
    v += d <= 0 ? (us < 5 ? 1 : .3) + (us + x.dominance(m) > them ? 1.6 : .4) * last : .9 * last * Math.max(0, 1 - d / 40);
    if (x.inCamp(side, x0, z0, m.r)) { const foes = x.headCount(x.inCampOf(side, e)), own = x.headCount(x.inCampOf(side, side).filter(q => q !== m)); if (foes && own <= foes) v += 1.6; }
  } else if (G.scen === 'capture_control') {
    let pull = 0; const foot = !m.engine;
    for (const o of foot ? G.obj : []) {
      if (o.own === side && !en.some(q => within(o, q, q.x, q.z, 8))) continue;
      const d = Math.hypot(x0 - o.x, z0 - o.z) - m.r - o.r, mate = fr.some(q => within(o, q, q.x, q.z, .1)), foes = en.some(q => within(o, q, q.x, q.z, .1));
      const w = mate ? .2 : o.own === side ? .8 : foes ? 1.4 : 2.6;
      if (d <= .1) v += w; else pull = Math.max(pull, w * .6 * Math.max(0, 1 - d / 30));
    }
    v += pull;
  } else if (x.scenOf().arts) {
    if (x.artsOf(m).length && G.scen === 'treasure_hoard') return !hides(side) ? 0 : x.engaged(m) ? 0 : (24 + x.edgeSg(side) * z0) * .06;   // back to our own side with it
    if (x.artsOf(m).length) return (48 - toExit(m, side, z0)) * (x.engaged(m) ? 0 : .3);   // off the table with it
    let pull = 0;
    for (const o of G.obj) {
      if (o.gone) continue;
      const d = Math.hypot(x0 - o.x, z0 - o.z) - m.r - o.r, holder = o.carrier != null ? G.models[o.carrier] : null;
      if (holder) { pull = Math.max(pull, (holder.side === side ? .5 : 1.4) * Math.max(0, 1 - d / 30)); continue; }   // guard ours, run theirs down
      if (d <= 3) v += .25;
      if (!mayTake(m, o)) { pull = Math.max(pull, .6 * Math.max(0, 1 - d / 30)); continue; }
      const mate = fr.some(q => within(o, q, q.x, q.z, .1) && mayTake(q, o));
      if (d <= .1) v += mate ? .3 : 3; else pull = Math.max(pull, (mate ? .4 : 1.6) * Math.max(0, 1 - d / 30));
    }
    v += pull;
  } else if (G.scen === 'destroy_supplies') {
    let pull = 0;
    for (const o of G.obj) {
      if (o.gone) continue;
      const d = Math.hypot(x0 - o.x, z0 - o.z) - m.r - o.r;
      if (o.side === e) {
        const others = fr.filter(q => within(o, q, q.x, q.z, .12) && !x.engaged(q)).length;
        if (d <= .12) v += others ? .4 : 3.4;
        else if (!others) {
          // one raider per marker: the free non-Hero model that can get there soonest
          const free = x.alive(side).filter(q => !x.isHero(q) && !x.engaged(q)), eta = q => (Math.hypot(q.x - o.x, q.z - o.z) - q.r - o.r) / Math.max(1, x.S(q).mv);
          const raider = free.sort((a, b) => eta(a) - eta(b))[0];
          pull = Math.max(pull, (raider === m ? 4.5 : 1.2) * Math.max(0, 1 - d / 40));
        }
      } else {
        const foes = en.filter(q => within(o, q, q.x, q.z, 10)).length;
        if (foes && d <= 3) v += .5 + .4 * Math.min(3, foes);
      }
    }
    v += pull;
  }
  return v;
}

/* Artefacts: who can free a buried Artefact (Infantry), and who can pick up a loose one (not Cavalry) */
const mayTake = (m, o) => { const x = E(); return !m.engine && m.on == null && !x.isCav(m) && !x.flag(m, 'warBeast') && !x.flag(m, 'chariot') && (o.found || x.kwHas(m, 'Infantry')); };
/* the lane to the enemy's edge with the fewest enemies in it */
function laneOf(m, side, en) {
  const x = E(); let best = null;
  for (const px of [-20, -15, -10, -5, 0, 5, 10, 15, 20]) { const c = Math.abs(px - m.x) * .09 + en.reduce((t, e) => t + (x.edgeSg(side) * (m.z - e.z) > -1 ? Math.max(0, 1 - Math.abs(e.x - px) / 8) : 0), 0); if (!best || c < best.c) best = { c, px }; }
  return { o: { x: best.px, z: -x.edgeSg(side) * x.HALF, r: 0 }, r: 0, v: 4, exit: 1 };
}
/* Treasure Hoard: the quietest place on our own side for whoever carries an Artefact */
function homeOf(m, side, en) {
  const x = E(), z = x.edgeSg(side) * 18; let best = null;
  for (const px of [-18, -12, -6, 0, 6, 12, 18]) { const c = Math.hypot(px - m.x, z - m.z) * .06 + en.reduce((t, e) => t + Math.max(0, 1 - Math.hypot(e.x - px, e.z - z) / 14), 0); if (!best || c < best.c) best = { c, px }; }
  return { o: { x: best.px, z, r: 0 }, r: 3, v: 5 };
}
/* ---------- the battle plan: who goes for which objective ----------
   Once a turn the army is divided: some models get a task (a place to be), the others fight. The Victory Points of a scenario are mostly won by
   models that stand in the right place when the battle ends, or that leave the table in time, and a model with a task does not let itself be drawn into a fight. */
let planMemo = { key: '', to: {} };
let flank = {};
function plan(side) {
  const x = E(), G = x.G; if (!skill('plan')) return {};
  const key = G.gid + side + G.turn; if (planMemo.key === key) return planMemo.to;
  const to = {}, foe = x.other(side), mine = x.alive(side).filter(m => !m.engine && m.on == null && !x.flag(m, 'warBeast') && !x.flag(m, 'chariot') && m.siegeOf == null && m.gunOf == null && m.demo == null && !m.traitor && m.drumOf == null), en = x.alive(foe).filter(m => !m.engine);
  const free = () => mine.filter(m => !to[m.id] && !(x.engaged(m) && en.length)), mv = m => Math.max(1, x.S(m).mv), dist = (m, o) => Math.max(0, Math.hypot(m.x - o.x, m.z - o.z) - m.r - o.r);
  const near = (l, o, d) => l.filter(q => within(o, q, q.x, q.z, d)), big = m => x.isHero(m) || x.isMonster(m) || m.gear.banner;
  // the cheapest model that is there soonest; an archer can shoot from an objective
  const pick = (o, ok = () => true, cost = m => pointsValue(m, side) * .5 - (m.gear.missile ? 1 : 0)) => free().filter(ok).map(m => ({ m, s: dist(m, o) / mv(m) + cost(m) })).sort((a, b) => a.s - b.s).map(c => c.m);
  if (G.scen === 'domination' || G.scen === 'stake_claim') {
    const max = Math.max(2, Math.round(mine.length * .4)); let n = 0;
    const list = G.obj.map(o => { const e = near(en, o, 8).reduce((s, q) => s + x.dominance(q), 0), d = Math.min(...mine.map(m => dist(m, o) / mv(m))), ed = Math.min(99, ...en.map(m => dist(m, o) / mv(m))); return { o, e, d, ed }; }).sort((a, b) => a.e - b.e || a.d - b.d);
    for (const { o, e } of list) {
      if (e > 2 || n >= max) continue;   // where the enemy stands in numbers the army goes, not one man
      for (const m of pick(o, q => !big(q)).slice(0, e ? Math.min(max - n, e + 1) : 1)) { to[m.id] = { o, r: e ? 3 : 1.5, v: 3 }; n++; }
    }
  } else if (G.scen === 'destroy_supplies') {
    const max = Math.max(2, Math.round(mine.length * .35)); let n = 0;
    const list = G.obj.filter(o => !o.gone && o.side === foe).map(o => ({ o, e: near(en, o, 6).length, d: Math.min(...mine.map(m => dist(m, o) / mv(m))) })).sort((a, b) => a.e * 1.5 + a.d - b.e * 1.5 - b.d);
    for (const { o, e } of list) { if (n >= max) break; for (const m of pick(o, q => !big(q), q => pointsValue(q, side) * .25).slice(0, e ? 3 : 2)) if (n < max) { to[m.id] = { o, r: .1, v: 4 }; n++; } }
    // one or two stay near our own markers that a raider could reach
    for (const o of G.obj.filter(o => !o.gone && o.side === side)) if (en.some(e => dist(e, o) / mv(e) <= 2) && !near(mine, o, 4).some(m => !to[m.id])) { const m = pick(o, q => !big(q))[0]; if (m && dist(m, o) <= 14) to[m.id] = { o, r: 1.5, v: 1.5 }; }
  } else if (G.scen === 'lead_from_the_front') {
    const hs = free().filter(m => x.isHero(m) && x.dominance(m) > 0), pairs = [];
    for (const m of hs) for (const o of G.obj) {
      const rivals = en.filter(q => x.isHero(q) && x.dominance(q) > 0 && within(o, q, q.x, q.z, 6)), top = Math.max(-1, ...rivals.map(q => x.tierRank(q)));
      pairs.push({ m, o, s: dist(m, o) / mv(m) + (!rivals.length ? 0 : x.tierRank(m) > top ? 1.5 : 4) + pointsValue(m, side) * .05 });
    }
    pairs.sort((a, b) => a.s - b.s); const used = new Set();
    for (const c of pairs) if (!to[c.m.id] && !used.has(c.o)) { used.add(c.o); to[c.m.id] = { o: c.o, r: 2.8, v: 4, soft: 1 }; }
  } else if (G.scen === 'reconnoitre') {
    // points: more, twice (at least two) or three times (at least three) as many gone as the enemy: enough runners to get there, and the rest hold the enemy back
    const cnt = s => G.models.reduce((n, m) => n + (m.side === s ? m.escaped || 0 : 0), 0), out = cnt(side), theirs = cnt(foe) + en.filter(e => toExit(e, foe) <= 1.5 * mv(e)).length;
    const want = Math.max(3, 3 * theirs) + 1 - out, max = Math.round(mine.length * .5), n = Math.min(max, Math.max(0, want) + 2);
    const lane = m => en.filter(e => !x.engaged(e) && x.edgeSg(side) * (m.z - e.z) > 0 && Math.abs(e.x - m.x) < 7).length;
    for (const m of free().map(m => ({ m, s: toExit(m, side) / mv(m) + lane(m) * .4 + (m.gear.banner ? 3 : 0) + (x.isHero(m) ? -.3 : 0) + (m.general && lane(m) > 1 ? 1 : 0) })).sort((a, b) => a.s - b.s).slice(0, n).map(c => c.m)) {
      to[m.id] = laneOf(m, side, en);
    }
  } else if (G.scen === 'command_battlefield') {
    // a few men for every quarter that is not lost anyway; the army fights where the enemy is
    const max = Math.max(2, Math.round(mine.length * .45)); let n = 0;
    const list = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], q) => ({ o: { x: a * 13, z: b * 13, r: 0 }, e: x.quarterMen(foe)[q], a, b })).sort((p, q) => p.e - q.e);
    for (const { o, e, a, b } of list) {
      if (e > 4 || n >= max) continue;
      const own = mine.filter(m => to[m.id] == null && x.quarterAt(m.x, m.z, m.r) >= 0 && m.x * a > 0 && m.z * b > 0).length; if (own > Math.max(2, 2 * e)) { const m = pick(o, q => !big(q) && q.x * a > 0 && q.z * b > 0)[0]; if (m) { to[m.id] = { o, r: 5, v: 2 }; n++; } continue; }
      for (const m of pick(o, q => !big(q)).slice(0, Math.min(max - n, e ? e + 1 : 2))) { to[m.id] = { o, r: 5, v: 3 }; n++; }
    }
  } else if (G.scen === 'capture_control') {
    const max = Math.max(2, Math.round(mine.length * .5)); let n = 0;
    const list = G.obj.map(o => ({ o, e: near(en, o, 6).length, d: Math.min(...mine.map(m => dist(m, o) / mv(m))) })).sort((a, b) => (a.o.own === side) - (b.o.own === side) || a.e - b.e || a.d - b.d);
    for (const { o, e } of list) {
      if (n >= max) break;
      if (o.own === side && !en.some(q => dist(q, o) <= 1.5 * mv(q))) continue;   // ours, and nobody near: it stays ours
      if (e > 4) continue;
      for (const m of pick(o, q => !big(q)).slice(0, e ? Math.min(3, e + 1) : 1)) if (n < max) { to[m.id] = { o, r: .08, v: 4 }; n++; }
    }
  } else if (G.scen === 'seize_prizes') {
    for (const m of mine) if (x.artsOf(m).length) to[m.id] = Object.assign(laneOf(m, side, en), { v: 6 });
    // one man for every Artefact, and then a second for the buried ones: the first Test often fails
    for (const second of [0, 1]) for (const o of G.obj) if (!o.gone && o.carrier == null && !(second && o.found)) { const m = pick(o, q => mayTake(q, o) && !q.general && !q.gear.banner, q => (o.found ? 0 : (x.S(q).i - 6) * .25) + pointsValue(q, side) * .15)[0]; if (m) to[m.id] = { o, r: .08, v: 5 }; }
  } else if (G.scen === 'treasure_hoard') {
    if (hides(side)) for (const m of mine) if (x.artsOf(m).length) to[m.id] = homeOf(m, side, en);
    // one man for every Artefact that is not deep among the enemy, the nearest first, and a second for the buried ones: the first Test often fails
    const max = Math.max(2, Math.round(mine.length * .6)), list = G.obj.filter(o => !o.gone && o.carrier == null).map(o => ({ o, e: near(en, o, 6).length, d: Math.min(...mine.map(m => dist(m, o) / mv(m))) })).sort((a, b) => a.e + a.d - b.e - b.d); let n = 0;
    for (const second of [0, 1]) for (const { o, e } of list) if (n < max && e <= 3 && !(second && o.found)) { const m = pick(o, q => mayTake(q, o) && !q.general && !q.gear.banner, q => (o.found ? 0 : (x.S(q).i - 6) * .25) + pointsValue(q, side) * .15)[0]; if (m) { to[m.id] = { o, r: .08, v: 5 }; n++; } }
    // up to three slip through to the enemy's side of the table: 1 point for one, 2 for three
    const lead = m => -x.edgeSg(side) * m.z;
    if (G.turn >= 3 && mine.length >= 8) for (const m of free().filter(q => !big(q) && lead(q) > -6).sort((a, b) => lead(b) / mv(b) - lead(a) / mv(a)).slice(0, 3)) to[m.id] = { o: { x: laneOf(m, side, en).o.x, z: -x.edgeSg(side) * 18, r: 0 }, r: 4, v: 2.5 };
  } else if (G.scen === 'clash_moonlight') {
    // twice as many as the enemy near the centre, but no more than that needs: slain Heroes and a Broken army are worth more
    const o = G.obj[0], e = near(en, o, 6).reduce((t, q) => t + x.dominance(q), 0), want = Math.min(Math.round(mine.length * .4), Math.max(2, 2 * e));
    for (const m of pick(o, q => !big(q)).slice(0, want)) to[m.id] = { o, r: 2.5, v: 3, soft: 1 };
  } else if (G.scen === 'storm_camp') {
    // a storming party for the enemy's camp, with a banner once it is likely to be captured; the others fight, and some go home when the enemy comes
    const [cx, cz] = G.camp[foe], theirs = x.headCount(x.inCampOf(foe, foe)), us = x.headCount(x.inCampOf(foe, side)), o = { x: cx * 15, z: cz * 15, r: 0 };   // 4″ around this spot is wholly inside the camp
    const [hx, hz] = G.camp[side], raid = x.headCount(x.inCampOf(side, foe)), held = x.headCount(x.inCampOf(side, side));
    if (raid && held <= raid + 1) for (const m of pick({ x: hx * 15, z: hz * 15, r: 0 }, q => !big(q)).slice(0, raid + 2 - held)) to[m.id] = { o: { x: hx * 15, z: hz * 15, r: 0 }, r: 4, v: 3 };
    // the armies meet on the line between the camps, so the party goes round the side where the fewest enemies stand
    const lat = q => (q.z * cx - q.x * cz) / Math.SQRT2, on = q => (q.x * cx + q.z * cz) / Math.SQRT2, crowd = k => en.filter(q => lat(q) * k > 3 && on(q) < 16).length;
    if (flank.g !== G) flank = { g: G };
    if (!flank[side]) flank[side] = (crowd(1) - crowd(-1) || (mine.filter(m => lat(m) > 0).length * 2 >= mine.length ? -1 : 1)) > 0 ? -1 : 1;   // once chosen the party keeps to it
    const hand = flank[side], way = { x: (cx * 3 - cz * hand * 14) / Math.SQRT2, z: (cz * 3 + cx * hand * 14) / Math.SQRT2, r: 0 };
    const strong = mine.length >= 1.5 * en.length, want = Math.min(Math.round(mine.length * (strong ? .7 : .4)), Math.max(strong ? 8 : 5, theirs + 2)), past = m => on(m) > 1 || dist(m, o) < 16;
    const party = free().filter(q => !big(q) && !q.general).map(m => ({ m, s: (past(m) ? dist(m, o) : dist(m, way) + 23) / mv(m) + pointsValue(m, side) * .15 })).sort((p, q) => p.s - q.s).slice(0, want);
    for (const { m } of party) to[m.id] = past(m) ? { o, r: 4, v: 5 } : { o: way, r: 1, v: 4 };
    if (us > theirs) for (const m of [free().filter(q => q.gear.banner), free().filter(q => x.isHero(q))].map(l => l.sort((a, b) => dist(a, o) - dist(b, o))[0])) if (m) to[m.id] = { o, r: 4, v: 4 };
  } else if (G.scen === 'hold_ground') {
    // the battle can only end once an army is Broken: until that is near, what counts is winning the fights
    const g = goals(); if (Math.min(g.good.left, g.evil.left) <= 3 || g.good.broken || g.evil.broken) for (const m of mine) to[m.id] = { o: G.obj[0], r: x.objRange() - 1, v: 2, soft: 1 };
  }
  planMemo = { key, to }; return to;
}
const taskOf = (m, side) => plan(side)[m.id];
/* how well a place suits the task: every inch closer counts, being there counts most */
function taskValue(t, m, x0, z0) {
  const d = t.exit ? Math.max(0, E().HALF - m.r + E().edgeSg(m.side) * z0) + Math.abs(x0 - t.o.x) * .25 : Math.max(0, Math.hypot(x0 - t.o.x, z0 - t.o.z) - m.r - t.o.r - t.r);
  return W(m.side, 'goal') * (t.v * (d <= 0 ? .8 : 0) - d * (t.soft ? .22 : .32));
}
/* what a Charge costs a model that has a task: nothing when it stays in place, or when the enemy is in the way */
function taskCharge(t, m, e, side, spot) {
  const d = (a, b) => Math.max(0, Math.hypot(a - t.o.x, b - t.o.z) - m.r - t.o.r - Math.max(t.r, 1)), at = spot ? d(spot.x, spot.z) : d(e.x, e.z);
  if (t.exit) return -t.v * W(side, 'goal') * .8;
  return at <= .3 && t.r > .5 ? .8 : -W(side, 'goal') * (t.soft ? .4 : .8) * Math.min(t.v, .5 + at * .3);
}

/* Spoils of War (Expedition to the East): two Warriors a turn walk to the nearest pieces of terrain that nobody has searched. The NPC does not look where
   the treasure lies: it only knows which pieces turned out to be empty. Heroes and banner bearers stay with the army. */
const mayLeave = m => { const x = E(); return !x.isHero(m) && !m.gear.banner && !m.general; };
let spoilsPlan = { g: null, key: '', to: {} };
function spoilsTargets(side) {
  const x = E(), G = x.G, sd = G.sides[side]; if (sd.key !== 'EE' || sd.treasure == null || sd.spoils) return {};
  const done = sd.searched || [], key = side + G.turn + ':' + done.length; if (spoilsPlan.g === G && spoilsPlan.key === key) return spoilsPlan.to;
  const to = {}, ps = x.spoilsPieces().filter(p => !done.includes(p.id)), foes = x.foesOf(side), pairs = [];
  for (const m of x.alive(side)) if (mayLeave(m) && !x.engaged(m)) for (const p of ps) pairs.push({ m, p, d: Math.max(0, x.pieceGap(p, m.x, m.z, m.r)) + (foes.some(e => x.pieceGap(p, e.x, e.z, e.r) < 5) ? 8 : 0) });
  pairs.sort((a, b) => a.d - b.d);
  for (const c of pairs) { if (Object.keys(to).length >= 2) break; if (to[c.m.id] == null && !Object.values(to).includes(c.p.id)) to[c.m.id] = c.p.id; }
  spoilsPlan = { g: G, key, to }; return to;
}
function spoilsValue(m, x0, z0, side) {
  const x = E(), sd = x.G.sides[side]; if (sd.key !== 'EE' || sd.spoils) return 0;
  const id = spoilsTargets(side)[m.id]; if (id == null) return 0;
  const d = Math.max(0, x.pieceGap(x.spoilsPieces()[id], x0, z0, m.r));
  return d <= .12 ? 4.5 : 3.5 * Math.max(0, 1 - d / 40);
}
/* at the end of his Activation a Warrior searches the terrain he touches */
async function searchFor(m) { const x = E(); if (x.G.sides[m.side].key !== 'EE' || !m.alive || !mayLeave(m)) return; const p = x.searchable(m)[0]; if (p) await x.searchTerrain(m, p.id); }

/* Artefacts: at the end of his Move an Infantry model tries to free the Artefact he touches */
async function freeArt(m) { const x = E(), o = m.alive && !m.st.cast && x.buried(m)[0]; if (o) await x.uncover(m, o.id); }

/* ---------- stance: how hard the whole army presses ---------- */
let stanceCache = { key: '', v: 1 };
function stance(side) {
  const x = E(), G = x.G, key = side + G.turn + ':' + G.ver;
  if (stanceCache.key === key) return stanceCache.v;
  const sum = s => x.alive(s).reduce((a, m) => a + value(m, m.side), 0);
  const mine = sum(side), theirs = sum(x.other(side)) || 1, ratio = mine / theirs;
  const bows = s => x.alive(s).filter(m => m.gear.missile && MISSILES[m.gear.missile].bow).length;
  let k = 1;
  if (ratio >= 1.15) k += .35; else if (ratio >= .9) k += .15;
  if (G.turn >= 3) k += .15;                                  // do not dither: close in as the battle goes on
  if (bows(side) > bows(x.other(side)) * 1.5 && G.turn <= 2 && ratio < 1.15) k -= .25; // a bow army may let the enemy come
  if (G.sides[x.other(side)].broken) k += .3;                // finish a broken army
  stanceCache = { key, v: k };
  return k;
}
/* ---------- Lothlórien habits ---------- */
function lorienValue(m, x0, z0, side) {
  const x = E(), G = x.G; let v = 0;
  // Galadriel or Celeborn touching the Mirror adds 1 to the Priority roll
  if ((m.uid === 'galadriel' || m.uid === 'celeborn') && G.props) for (const o of G.props) if (!o.gone && o.owner === side && Math.hypot(x0 - o.x, z0 - o.z) - m.r - o.r <= .12) v += .7;
  // the enemy's Mirror is worth breaking
  if (G.props) for (const o of G.props) if (!o.gone && (o.kind === 'dwarfMirror' || o.kind === 'stash')) { if (o.owner !== side && Math.hypot(x0 - o.x, z0 - o.z) - m.r - o.r <= .12) v += .3; }   // a Dwarven Mirror goes when he only walks up to it
    else if (!o.gone && o.kind === 'campfire') { const d = Math.hypot(x0 - o.x, z0 - o.z) - m.r - o.r; if (o.owner === side && x.U(m).flags.campTroll) v += d <= (x.hoardHas(side, 'warmfire') ? 18 : 6) ? .35 : 0; else if (o.owner !== side && d <= .12 && x.hoardHas(o.owner, 'warmfire')) v += .1; }   // the Trolls fight best near their fire
    else if (!o.gone && o.kind === 'livestock') { if (o.owner === side && m.w < m.wMax && x.U(m).flags.campTroll && Math.hypot(x0 - o.x, z0 - o.z) - m.r - o.r <= 3) v += .9; }   // a wounded Troll wants his supper
    else if (!o.gone && !o.carried && o.owner !== side) { const d = Math.hypot(x0 - o.x, z0 - o.z) - m.r - o.r; if (d <= .12) v += .25 + .15 * x.S(m).a * Math.max(0, x.S(m).s - 3); }
  // a Drummer stays with his Drum; a Blackshield Drummer and his Bearer keep touching
  if (m.drumOf != null && G.props) {
    const o = G.props.find(p => p.id === m.drumOf && !p.gone);
    if (o && !o.carried && Math.hypot(x0 - o.x, z0 - o.z) - m.r - o.r <= 1) v += .6;
    if (o && o.carried) { const mate = x.alive(side).find(q => q !== m && q.drumOf === m.drumOf); if (mate && Math.hypot(mate.x - x0, mate.z - z0) - mate.r - m.r <= .3) v += .6; }
  }
  // a Herald keeps touching his King's Champion: +1 Defence for both, and his Fate points at hand
  if (x.flag(m, 'lifeGuard')) { const c = x.alive(side).find(o => o.uid === 'kings_champion' && o.wb === m.wb); if (c && Math.hypot(c.x - x0, c.z - z0) - c.r - m.r <= .06) v += .9; }
  // a Foe Spear stands behind an Iron Shield, who fights without the -1 then
  if (x.flag(m, 'foeSpear') && x.alive(side).some(o => x.flag(o, 'ironShield') && Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= .1)) v += .45;
  // cloaked archers like woods and terrain to hide in (Stalk Unseen)
  if (m.gear.cloak && m.gear.missile && !x.isCav(m) && x.inWood(x0, z0)) v += .35;
  // Celeborn stays close to his warriors (Battle Wisdom)
  if (x.flag(m, 'battleWisdom')) v += Math.min(.6, .1 * x.alive(side).filter(o => o !== m && !x.isHero(o) && x.kwHas(o, 'Lothlórien') && Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= 3).length);
  // warriors drift toward Celeborn
  if (!x.isHero(m) && x.kwHas(m, 'Lothlórien')) { const c = x.alive(side).find(o => x.flag(o, 'battleWisdom')); if (c && Math.hypot(c.x - x0, c.z - z0) - c.r - m.r <= 3) v += .12; }
  return v;
}
/* ---------- positions ---------- */
/* Elrond, the Witch-king and their like cast and then fight: they go forward with the line instead of standing back as a wizard does */
const battleMage = m => { const s = E().S(m); return s.a >= 2 && s.f >= 5 && s.d >= 6; };
function posValue(m, x0, z0, side, cost) {
  const x = E(), en = x.foesOf(side), fr = x.alive(side).filter(o => o !== m);
  const ghost = { x: x0, z: z0, r: m.r };
  const ed = o => Math.hypot(o.x - x0, o.z - z0) - o.r - m.r;
  let v = 0;
  const dN = en.length ? Math.min(...en.map(ed)) : 30;
  const Wm = m.gear.missile ? MISSILES[m.gear.missile] : null, task = skill('plan') && taskOf(m, side);
  if (!x.isHero(m) && !m.gear.missile && en.some(o => x.isCharge(o) && ed(o) <= .06)) v += 1.4;   // it disables the Demolition Charge by standing there
  if (task && !(task.soft && x.U(m).powers && !battleMage(m))) v += taskValue(task, m, x0, z0) - (task.soft ? dN * .05 * W(side, 'advance') : 0);
  else if (x.U(m).powers && !battleMage(m)) {
    // casters want enemies inside their spell ranges, but not inside charge reach
    const heroes = en.filter(e => x.isHero(e) || x.isMonster(e));
    const dH = heroes.length ? Math.min(...heroes.map(ed)) : dN;
    v -= Math.abs(dN - 10) * .1 * W(side, 'magic');
    if (dN <= 12) v += .6 * W(side, 'magic');
    if (dH <= 17) v += .5 * W(side, 'magic');
  } else if (Wm && (Wm.bow || Wm.sling) && (side !== 'good' || en.some(e => !x.engaged(e)))) {
    // Good may never shoot into a fight: once every enemy is locked in combat, a Good archer joins the fighting instead
    const marks = side === 'good' ? en.filter(e => !x.engaged(e)) : en, dB = Math.min(...marks.map(ed));
    const range = x.night() && !x.darkEyes(m) ? Math.min(Wm.r, x.NIGHT_SIGHT) : Wm.r, ideal = range * .8;   // at night an archer has to come closer
    v -= Math.abs(dB - ideal) * .06 * W(side, 'advance');
    if (cost <= x.S(m).mv / 2 + 1e-6) v += W(side, 'shootHold') * (marks.some(e => ed(e) <= range) ? .8 : .2);
  } else if (x.flag(m, 'catapult') && dN > 14) { if (cost < .05) v += 2 * W(side, 'shootHold'); }   // the Catapult Troll stands and shoots until the enemy is near
  else v -= dN * .09 * W(side, 'advance') * stance(side) + (dN > 12 ? (dN - 12) * .05 : 0);
  // threat of being charged next
  let threat = 0;
  const sm = x.S(m), myF = sm.f, myA = sm.a;
  const near = fr.filter(o => Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= 1.2).length;
  // cohesion counts only friends that have already taken their place this turn, so the line advances together instead of waiting for the slowest
  const placed = fr.filter(o => (o.st.moved || o.st.act === 2 || x.engaged(o) || x.G.phase !== 'move') && Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= 1.2).length;
  const threats = [], att = [];
  for (const e of en) {
    if (x.engaged(e)) continue;
    const reach = x.S(e).mv + (x.isHero(e) && e.M > 0 ? 3 : 0) + .5;
    if (ed(e) > reach) continue;
    const pThem = duelWin(attacksOf(e, true, [m]), x.S(e).f, myA + near * .7, myF);
    const loss = pThem * attacksOf(e, true, [m]) * pW(strengthOf(e), defOf(m)) * value(m, side) / Math.max(1, m.w);
    const gain = (1 - pThem) * (myA + near * .5) * pW(strengthOf(m), x.partD(e, 'rider')) * value(e, side) / Math.max(1, e.w);
    threats.push(loss - gain); att.push(e);
  }
  // Moving first (with Priority), every enemy in reach WILL charge after us this turn, and a human player
  // gangs up to three on one: their Duel dice add up and a lone model is soon Trapped. Moving second, the
  // enemy has already moved and can only come next turn, when we may well move first ourselves.
  // A stronger army fears them less.
  threats.sort((a, b) => b - a);
  const first = x.G.phase === 'move' && x.G.priority === side, line = skill('line');
  // friends shoulder to shoulder cover his flanks: fewer enemies can get at him at once
  const wings = line ? fr.filter(o => !x.isCav(o) && (o.st.moved || o.st.act === 2 || x.engaged(o)) && Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= .8).length : 0;
  if (first && att.length > 1 && wings < 2) {
    const gang = att.map(e => ({ e, hit: attacksOf(e, true, [m]) * pW(strengthOf(e), defOf(m)) })).sort((a, b) => b.hit - a.hit).slice(0, wings ? 2 : 3);
    const dice = gang.reduce((s2, g) => s2 + attacksOf(g.e, true, [m]), 0), fT = Math.max(...gang.map(g => x.S(g.e).f));
    const pThem = duelWin(dice, fT, Math.round(myA + near * .7), myF), hits = gang.reduce((s2, g) => s2 + g.hit, 0);
    const loss = pThem * hits * (1 + .5 * (gang.length - 1)) * value(m, side) / Math.max(1, m.w);   // ganged models are often Trapped: double Strikes
    const weakest = gang.reduce((a, g) => (value(g.e, side) / Math.max(1, g.e.w) < value(a.e, side) / Math.max(1, a.e.w) ? g : a));
    const gain = (1 - pThem) * (myA + near * .5) * pW(strengthOf(m), x.partD(weakest.e, 'rider')) * value(weakest.e, side) / Math.max(1, weakest.e.w);
    threat = Math.max(threats[0], loss - gain);
  } else threat = (threats[0] || 0) + (threats[1] || 0) * .6;
  v -= W(side, 'threat') * threat * (first ? .85 : .3) / stance(side);
  v += W(side, 'cohesion') * Math.min(3, placed) * .25;
  if (x.canSpear(m) && fr.some(o => Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= .1 && x.canSupport(m, o))) v += W(side, 'support') * 1.4;
  if (!x.isHero(m)) { const cap = fr.find(o => o.captain && o.wb === m.wb); if (cap && Math.hypot(cap.x - x0, cap.z - z0) - cap.r - m.r <= 6) v += W(side, 'leader') * .35; }
  if (fr.some(o => (o.gear.banner || x.flag(o, 'bannerRange')) && Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= (x.flag(o, 'bannerRange') || x.flag(o, 'standard') || 3))) v += .2;
  else if (x.kwHas(m, 'Dwarf') && fr.some(o => x.flag(o, 'duBekar') && Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= 3)) v += .2;   // Du Bekar (Thorin)
  else if (x.G.sides[side].key === 'AT' && fr.some(o => o.uid === 'thror' && Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= 6)) v += .2;   // Army of Thrór: he counts as a banner
  else if (x.G.sides[side].key === 'HT' && !x.isHero(m) && x.kwHas(m, 'Mirkwood') && fr.some(o => o.uid === 'thranduil' && Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= 3)) v += .25;   // The Elves of Mirkwood, the King's Guard
  else if (x.G.sides[side].key === 'ED' && fr.some(o => (o.uid === 'thror' && x.kwHas(m, 'Erebor') || o.uid === 'girion' && x.kwHas(m, 'Dale')) && Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= 3)) v += .2;   // Lords of the Kingdoms
  else if (x.G.sides[side].key === 'SL' && m.uid !== 'alfrid' && x.kwHas(m, 'Lake-town') && fr.some(o => o.uid === 'bard' && Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= 6)) v += .35;   // Saviour of Lake-town: a banner and +1 Fight
  if (x.G.sides[side].key === 'EE' && fr.some(o => x.kwHas(o, x.kwHas(m, 'Dwarf') ? 'Gondor' : 'Dwarf') && Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= 1)) v += .2;   // Unlikely Allies
  if (x.G.sides[side].key === 'BFA' && fr.some(o => x.otherRace(o, m) && Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= 1)) v += .2;   // We stand together
  if (['DE', 'ED'].includes(x.G.sides[side].key) && fr.some(o => x.kwHas(o, x.kwHas(m, 'Dale') ? 'Erebor' : 'Dale') && Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= 1)) v += .2;   // Long-standing Alliance; in Erebor & Dale it brings both peoples into the same Combats
  if (x.flag(m, 'shieldwall') && m.gear.shield && fr.filter(o => x.flag(o, 'shieldwall') && Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= .1).length >= 2) v += .35;
  if (x.flag(m, 'holdBack')) v += dN * .09 * W(side, 'advance') * stance(side) - Math.max(0, 5.5 - dN) * .4;   // he stays behind the fighting, but near enough for the rules that reach 6″
  const by = (o, r) => Math.hypot(o.x - x0, o.z - z0) - o.r - m.r <= r;
  if (['sigrid', 'tilda'].includes(m.uid)) { if (fr.some(o => o.uid === 'bard' && by(o, 6))) v += .5; }
  else if (m.uid === 'bard') v += .15 * fr.filter(o => ['sigrid', 'tilda'].includes(o.uid) && by(o, 6)).length;   // Da! Down Here!
  else if (['braga', 'guard_captain', 'laketown_guard'].includes(m.uid)) { if (fr.some(o => o.uid === 'master_laketown' && x.will(o) > 0 && by(o, 6))) v += .15; }
  else if (m.uid === 'master_laketown') v += Math.min(1.2, fr.filter(o => ['braga', 'guard_captain', 'laketown_guard'].includes(o.uid) && by(o, 6)).reduce((s2, o) => s2 + (x.engaged(o) ? .25 : .1), 0));   // Moneybags
  else if (m.uid === 'alfrid' && fr.some(o => x.isHero(o) && x.kwHas(o, 'Lake-town') && by(o, 6))) v += .3;
  if (x.isCav(m) && x.inDifficult(x0, z0)) v -= .8;   // cavalry keep out of woods, marsh, water and rubble
  v -= lightningRisk(m, x0, z0, side, dN);
  v += objValue(m, x0, z0, side) * (task ? .5 : skill('plan') ? W(side, 'goal') : 1) + spoilsValue(m, x0, z0, side);
  v += lorienValue(m, x0, z0, side);
  if (x.strafer(m) && !x.engaged(m)) v += Math.max(0, ...x.strafeTargets(m, m.st.from || [m.x, m.z], x0, z0).map(o => strafeValue(o, side)));   // Strafing Attack
  return v;
}
/* Saruman's Conjure Lightning (once per game) hits every model within 2″ of one point, so while it is
   unused and the lines have not met yet, the army keeps a little room between its models instead of
   marching in one tight block. Once the enemy is close, the line closes up for the fight. */
function lightningRisk(m, x0, z0, side, dN) {
  const x = E(), G = x.G, foe = x.other(side);
  if (foe !== 'evil' || G.sides.evil.key !== 'WH' || G.sides.evil.voice.lightning) return 0;
  if (!x.alive('evil').some(o => o.uid === 'saruman')) return 0;
  if (dN <= 8) return 0;
  // a point can be placed between two models whose centres are up to 4″ + both radii apart
  const close = x.alive(side).filter(o => o !== m && Math.hypot(o.x - x0, o.z - z0) <= 4 + o.r + m.r).length;
  return Math.min(4, close) * .22 * (x.isHero(m) ? 1.5 : 1);
}
function candidates(m, side) {
  const x = E(), G = x.G, en = x.foesOf(side), fr = x.alive(side);
  const budget = x.moveBudget(m), out = [[m.x, m.z, 'stay']];
  if (budget <= 0) return out;
  const cen = arr => arr.length ? [arr.reduce((s, o) => s + o.x, 0) / arr.length, arr.reduce((s, o) => s + o.z, 0) / arr.length] : [0, 0];
  const nearest = en.slice().sort((a, b) => x.cdist(a, m) - x.cdist(b, m))[0];
  const targets = [];
  if (nearest) targets.push([nearest.x, nearest.z]);
  if (en.length) targets.push(cen(en));
  targets.push(cen(fr)); targets.push([0, 0]);
  { const t = skill('plan') && taskOf(m, side); if (t) { targets.unshift([t.o.x, t.o.z]); const d = Math.hypot(t.o.x - m.x, t.o.z - m.z); for (const k of [1.2, -1.2, 1.6, -1.6]) targets.push([m.x + Math.sin(Math.atan2(t.o.x - m.x, t.o.z - m.z) + k) * d, m.z + Math.cos(Math.atan2(t.o.x - m.x, t.o.z - m.z) + k) * d]); } }
  if (G.scen === 'reconnoitre') for (const dx of [0, 8, -8]) targets.push([Math.max(-x.HALF + 1, Math.min(x.HALF - 1, m.x + dx)), -x.edgeSg(side) * (x.HALF - m.r)]);
  for (const o of (G.obj || [])) if (!o.gone && (o.kind === 'obj' || o.side !== side)) targets.push([o.x, o.z]);
  if (G.props) for (const o of G.props) if (!o.gone && !o.carried && (o.owner !== side || m.uid === 'galadriel' || m.uid === 'celeborn')) for (let a = 0; a < 8; a++) { const px = o.x + Math.sin(a * Math.PI / 4) * (o.r + m.r + .05), pz = o.z + Math.cos(a * Math.PI / 4) * (o.r + m.r + .05); if (Math.hypot(px - m.x, pz - m.z) <= budget) out.push([px, pz, 'mirror']); }
  for (const o of (G.obj || [])) if (!o.gone && o.carrier == null && (o.kind === 'supply' || G.scen === 'capture_control' || x.scenOf().arts)) for (let a = 0; a < 8; a++) {
    const px = o.x + Math.sin(a * Math.PI / 4) * (o.r + m.r + .05), pz = o.z + Math.cos(a * Math.PI / 4) * (o.r + m.r + .05);
    if (Math.hypot(px - m.x, pz - m.z) <= budget) out.push([px, pz, 'supply']);
  }
  for (const o of en) if (x.isCharge(o) && x.edge(m, o) <= budget) for (let a = 0; a < 8; a++) out.push([o.x + Math.sin(a * Math.PI / 4) * (o.r + m.r + .03), o.z + Math.cos(a * Math.PI / 4) * (o.r + m.r + .03)]);   // against it, to disable it
  if (x.strafer(m)) for (const e of en) { const d = x.cdist(m, e), a = Math.atan2(e.x - m.x, e.z - m.z); if (d > .5) for (const k of [e.r + m.r + 1.05, 3.6, budget - d - .05]) if (k > e.r + m.r && d + k <= budget) for (const o of [0, .15, -.15]) out.push([m.x + Math.sin(a + o) * (d + k), m.z + Math.cos(a + o) * (d + k)]); }   // Strafing Attack: land behind an enemy
  const goal = spoilsTargets(side)[m.id];   // the nearest spots against the terrain he is to search
  if (goal != null) { const near = x.spoilsSpots(x.spoilsPieces()[goal], m.r).map(([a, b]) => [a, b, Math.hypot(a - m.x, b - m.z)]).sort((a, b) => a[2] - b[2]); if (near.length) targets.push([near[0][0], near[0][1]]); for (const [a, b, d] of near.slice(0, 10)) if (d <= budget) out.push([a, b, 'spoils']); }
  const lv = level(), dense = training ? .6 : lv.cands;
  const scales = dense >= 1 ? [1, .66, .33] : [1, .5];
  const offs = dense >= 1.3 ? [0, .45, -.45, .9, -.9] : dense >= 1 ? [0, .5, -.5] : [0, .6];
  for (const [tx, tz] of targets) {
    const d = Math.hypot(tx - m.x, tz - m.z); if (d < .5) continue;
    const ang = Math.atan2(tx - m.x, tz - m.z);
    for (const sc of scales) for (const o of offs) {
      const L = Math.min(budget * sc, d - .1);
      out.push([m.x + Math.sin(ang + o) * L, m.z + Math.cos(ang + o) * L]);
    }
  }
  if (lv.line && en.length) {
    // just out of reach of the nearest enemy, so that he has to come to us; and shoulder to shoulder with friends who have taken their place
    const reach = x.S(nearest).mv + .7, d = x.cdist(nearest, m), ang = Math.atan2(nearest.x - m.x, nearest.z - m.z), L = d - nearest.r - m.r - reach;
    if (L > .5 && L < budget) for (const o of [0, .3, -.3, .6, -.6]) out.push([m.x + Math.sin(ang + o) * L, m.z + Math.cos(ang + o) * L]);
    else if (L < -.5) for (const o of [0, .5, -.5]) { const b = Math.min(budget, -L + .1); out.push([m.x - Math.sin(ang + o) * b, m.z - Math.cos(ang + o) * b]); }
    const placed = fr.filter(f => f !== m && !x.isCav(f) && (f.st.moved || x.engaged(f)) && x.edge(f, m) <= budget).sort((a, b) => x.cdist(a, nearest) - x.cdist(b, nearest)).slice(0, 4);
    for (const f of placed) { const a = Math.atan2(nearest.x - f.x, nearest.z - f.z), R = f.r + m.r + .08; for (const k of [Math.PI / 2, -Math.PI / 2, 2, -2]) out.push([f.x + Math.sin(a + k) * R, f.z + Math.cos(a + k) * R]); }
  }
  if (x.flag(m, 'lifeGuard') || x.flag(m, 'foeSpear')) for (const f of fr) {   // spots that touch the King's Champion or an Iron Shield
    if (f === m || x.edge(f, m) > budget + 1 || !(x.flag(m, 'lifeGuard') ? f.uid === 'kings_champion' && f.wb === m.wb : x.flag(f, 'ironShield'))) continue;
    const sg = Math.sign(f.z - (nearest ? nearest.z : 0)) || 1;
    for (let a = 0; a < 8; a++) out.push([f.x + Math.sin(a * Math.PI / 4) * (f.r + m.r + .02), f.z + sg * Math.cos(a * Math.PI / 4) * (f.r + m.r + .02), 'group']);
  }
  if (x.canSpear(m)) for (const f of fr) {
    if (f === m || x.edge(f, m) > budget + 1 || !x.canSupport(m, f)) continue;
    const foe = en.find(e => x.touching(e, f)) || nearest; if (!foe) continue;   // a pike that Supports touches no enemy
    const a = Math.atan2(f.x - foe.x, f.z - foe.z);
    for (const o of [0, .5, -.5]) out.push([f.x + Math.sin(a + o) * (f.r + m.r + .03), f.z + Math.cos(a + o) * (f.r + m.r + .03), 'support']);
  }
  return out.map(([cx, cz, tag]) => [Math.max(-x.HALF + m.r + .05, Math.min(x.HALF - m.r - .05, cx)), Math.max(-x.HALF + m.r + .05, Math.min(x.HALF - m.r - .05, cz)), tag]);
}
function along(pts, frac) {
  let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let left = L * frac; if (left <= .2) return null;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (left <= d) { const k = left / d; return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]; } left -= d; }
  return pts[pts.length - 1];
}
function bestMove(m, side) {
  const x = E(); const stay = { x: m.x, z: m.z, v: posValue(m, m.x, m.z, side, 0) + noise(side) * .2, stay: 1 }; if (dawdles(m)) return stay;
  const budget = x.moveBudget(m);
  // cheap estimate first (straight line), then check routes only for the most promising spots
  // friends that have not moved yet this turn and stand close enough to be in the way
  const waiting = x.alive(side).filter(o => o !== m && !o.st.moved && o.st.act !== 2 && !x.engaged(o) && x.edge(o, m) <= budget + 1);
  const inWay = (cx, cz) => waiting.some(o => Math.hypot(cx - o.x, cz - o.z) < o.r + m.r - .02);
  let terrainHit = 0, held = 0; // a better spot was out of reach only because friends that still have to move were in the way
  const list = [];
  for (const [cx, cz, tag] of candidates(m, side)) {
    if (tag === 'stay') continue;
    const d = Math.hypot(cx - m.x, cz - m.z); if (d < .3 || d > budget + 1e-6) continue;
    if (x.endTether(m, cx, cz)) continue;
    const bk = x.blockedAt(cx, cz, m);
    if (bk) {
      if (bk !== 'another model') terrainHit = 1;
      if (inWay(cx, cz) && !x.blockedAt(cx, cz, m, 0, waiting.find(o => Math.hypot(cx - o.x, cz - o.z) < o.r + m.r - .02)) && posValue(m, cx, cz, side, d) > stay.v) held = 1;
      continue;
    }
    list.push({ x: cx, z: cz, v: posValue(m, cx, cz, side, d) + noise(side) * .2 });
  }
  list.sort((a, b) => b.v - a.v);
  let tries = 0, missed = 0, cut0 = null; // a route cut short by a blocker is kept only if no whole route scores about as well
  for (const c of list) {
    if (c.v <= stay.v || tries >= 8) break;
    tries++;
    const p = x.findPath(m, c.x, c.z, 'move');
    if (p.err) {
      if (waiting.length) held = 1;
      missed = 1;
      // no route found (a model deep in a wood, say): try part of the way in a straight line, so it is never stuck there
      for (const k of [.66, .5, .33, .2]) {
        const px = m.x + (c.x - m.x) * k, pz = m.z + (c.z - m.z) * k;
        if (x.blockedAt(px, pz, m) || x.endTether(m, px, pz)) continue;
        const q = x.findPath(m, px, pz, 'move'); if (q.err || q.cost > budget + 1e-6) continue;
        const v2 = posValue(m, px, pz, side, q.cost);
        if (v2 > stay.v) return { x: px, z: pz, v: v2 };
        break;
      }
      continue;
    }
    if (p.cost > budget + 1e-6) {
      // difficult terrain on the way: go as far along that route as the Move allows
      const cut = along(p.pts, budget / p.cost * .97); if (!cut) continue;
      if (x.blockedAt(cut[0], cut[1], m) || x.endTether(m, cut[0], cut[1])) continue;
      const q = x.findPath(m, cut[0], cut[1], 'move'); if (q.err || q.cost > budget + 1e-6) continue;
      const v2 = posValue(m, cut[0], cut[1], side, q.cost);
      if (v2 > stay.v && (!cut0 || v2 > cut0.v)) cut0 = { x: cut[0], z: cut[1], v: v2 };
      continue;
    }
    const v = posValue(m, c.x, c.z, side, p.cost);
    if (v > stay.v) return cut0 && cut0.v > v + .15 ? cut0 : c;
  }
  if (cut0) return cut0;
  // nothing found among the usual spots (boxed in by trees or rocks, say): try short straight steps all round
  if (budget > 0 && (missed || (terrainHit && !list.some(c => c.v > stay.v)))) {
    let pick = null;
    for (let a = 0; a < 16; a++) for (const d of [budget, budget * .66, budget / 2, budget / 3, 1]) {
      const px = m.x + Math.sin(a * Math.PI / 8) * d, pz = m.z + Math.cos(a * Math.PI / 8) * d;
      if (Math.abs(px) > x.HALF - m.r || Math.abs(pz) > x.HALF - m.r || x.blockedAt(px, pz, m) || x.endTether(m, px, pz)) continue;
      const v0 = posValue(m, px, pz, side, d); if (v0 <= stay.v + .05 || (pick && v0 <= pick.v)) continue;
      const q = x.findPath(m, px, pz, 'move'); if (q.err || q.cost > budget + 1e-6) continue;
      pick = { x: px, z: pz, v: posValue(m, px, pz, side, q.cost) };
    }
    if (pick && pick.v > stay.v) { if (held) pick.held = 1; return pick; }
  }
  if (held) stay.held = 1;
  return stay;
}

/* ---------- magic ---------- */
function spellOptions(m, side) {
  const x = E(), G = x.G, out = [], en = x.alive(x.other(side)), fr = x.alive(side);
  const pw = U => U;
  const near12 = en.filter(e => x.edge(m, e) <= 12).length;
  for (const [key, rng, cv] of x.U(m).powers) {
    const P = POWERS[key];
    const tgts = P.self ? [m] : (P.friend ? fr : en).filter(t => !x.canTarget(m, key, t));
    for (const t of tgts) {
      let v = 0;
      switch (key) {
        case 'transfix': v = (x.isHero(t) || x.isMonster(t)) ? value(t, side) * (fr.some(f => x.edge(f, t) <= 10) ? .45 : .22) : 0; break;
        case 'flameburst': v = pW(6, x.partD(t, 'rider')) * value(t, side) / Math.max(1, t.w) * (t.F ? .6 : 1); break;
        case 'blast': v = pW(5, x.partD(t, 'rider')) * value(t, side) / Math.max(1, t.w) + (x.engaged(t) ? .6 : .2); break;
        case 'compel': v = x.isHero(t) && !x.engaged(t) ? value(t, side) * .2 : 0; break;
        case 'curse': v = x.isHero(t) && t.F > 0 ? value(t, side) * .12 : 0; break;
        case 'terrifying': v = near12 && !G.powers.some(p => p.key === key && p.caster === m.id) ? 1.2 : 0; break;
        case 'dismay': v = near12 >= 3 && !G.powers.some(p => p.key === key && p.caster === m.id) ? .7 + (G.sides[x.other(side)].broken ? .6 : 0) : 0; break;
        case 'foil': v = G.powers.some(p => p.caster === t.id && p.dur === 'e') ? 1.5 : 0; break;
        case 'fortify': v = x.isHero(t) && en.some(e => x.U(e).powers) && !G.powers.some(p => p.key === key && p.target === t.id) ? .5 : 0; break;
        case 'protection': v = x.isHero(t) && !G.powers.some(p => p.key === key && p.target === t.id) ? (en.some(e => x.U(e).powers && x.edge(e, t) <= 18) ? value(t, side) * .06 : 0) + (!x.engaged(t) ? en.filter(e => e.gear.missile && x.edge(e, t) <= 24).length * .08 : 0) : 0; break;
        case 'strengthen': v = x.isHero(t) && t.W < (x.U(t).mwf || [0, 0])[1] ? .35 : 0; break;
        case 'blinding': v = en.filter(e => e.gear.missile && MISSILES[e.gear.missile].bow).length >= 3 ? .8 : 0; break;
        case 'staffbroken': v = t.staff ? 2.4 : 0; break;
        case 'fog': v = !G.powers.some(p => p.key === key && p.caster === m.id) ? Math.min(.8, near12 * .08) : 0; break;
        case 'instill': v = !G.powers.some(p => p.key === key && p.caster === m.id) && G.priority !== side ? en.filter(e => x.edge(m, e) <= 6 && !x.engaged(e)).length * .3 : 0; break;
        case 'collapse': v = pW(7, x.partD(t, 'rider')) * value(t, side) / Math.max(1, t.w) * (t.F ? .6 : 1) + .25; break;
        case 'tremor': {
          const foe = en.slice().sort((a, b) => x.cdist(a, m) - x.cdist(b, m))[0]; if (!foe || x.edge(m, foe) > 5) break;
          const L = x.cdist(foe, m) || 1, dx = (foe.x - m.x) / L, dz = (foe.z - m.z) / L;
          const onLine = o => { const t = Math.max(0, Math.min(5, (o.x - m.x) * dx + (o.z - m.z) * dz)); return o !== m && Math.hypot(o.x - (m.x + dx * t), o.z - (m.z + dz * t)) <= o.r + .1; };
          v = en.filter(onLine).length * .45 - fr.filter(onLine).length * .5; break;
        }
        case 'drain': v = !x.engaged(t) && x.S(t).c < 10 ? (x.isHero(t) ? value(t, side) * .06 : 0) + (en.some(e => x.terrorOf(m, e)) ? .15 : 0) + (G.sides[x.other(side)].broken ? .3 : 0) : 0; break;
        case 'blackdart': { const part = x.isCav(t) ? x.easier(6, t) : 'rider'; v = pW(6, x.partD(t, part)) * (part === 'mount' ? 1.2 : value(t, side) / Math.max(1, t.w) * (t.F ? .6 : 1)); break; }
        case 'wither': v = x.S(t).s <= 1 ? value(t, side) : x.isHero(t) || x.isMonster(t) ? value(t, side) * .08 : 0; break;
        case 'aura': v = !G.powers.some(p => p.key === key && p.caster === m.id) ? fr.filter(o => x.edge(m, o) <= 6).length * (G.sides[side].broken ? .25 : .05) : 0; break;
        case 'panic': v = x.isCav(t) ? value(t, side) * .25 + .8 : 0; break;
        case 'banish': case 'chill': v = (x.isHero(t) ? value(t, side) / Math.max(1, t.w) : 1) * (t.F ? .6 : 1); break;
        case 'fury_orc': case 'fury_uruk': case 'fury_moria': case 'fury_beast': case 'fury_mordor': {
          if (G.powers.some(p => p.key === key && p.caster === m.id)) break;
          const n = fr.filter(o => x.kwHas(o, POWERS[key].kw) && x.edge(m, o) <= 6).length;
          v = n * (G.sides[side].broken ? .35 : en.some(e => x.terrorOf(e, m)) ? .2 : .06); break;
        }
        case 'bladewrath': v = x.engaged(t) || en.some(e => x.edge(t, e) <= x.S(t).mv) ? Math.max(0, 6 - x.S(t).s) * .25 * x.S(t).a : 0; break;
        case 'enrage': v = en.some(e => x.edge(t, e) <= x.S(t).mv + 1) ? .9 : 0; break;
        case 'renew': v = t.w < t.wMax ? (x.isHero(t) ? .5 + value(t, side) * .1 : .3) : 0; break;
        case 'naturesWrath': { const near = en.filter(e => x.edge(m, e) <= 3 && !e.prone); v = near.length * .3 + near.filter(e => x.engaged(e)).length * .3 + near.filter(e => x.isCav(e)).length * .5; if (near.length < 2) v *= .5; break; }
        case 'bruinen': { const near = en.filter(e => x.edge(m, e) <= 3); v = near.length * .35 + near.filter(e => x.engaged(e)).length * .25 + near.filter(e => x.isCav(e)).length * .3; if (near.length < 2) v *= .5; break; }
        case 'enchant': v = !t.fx.enchant && (x.engaged(t) || en.some(e => x.edge(t, e) <= x.S(t).mv + 1)) ? .25 * x.S(t).a * (x.isHero(t) ? 1.4 : 1) : 0; break;
        case 'blessing': v = t.F0 != null && t.F < t.F0 ? .45 + (x.engaged(t) ? .4 : 0) : 0; break;
        case 'vines': v = G.priority === side && !G.powers.some(p => p.key === 'vines' && p.caster === m.id) && en.filter(e => x.edge(m, e) <= 10).length >= 3 ? .6 : 0; break;
        case 'winds': v = x.engaged(t) ? value(t, side) * .12 + .4 : x.isCav(t) ? .7 : en.length && fr.some(f => x.edge(t, f) <= x.S(t).mv + 1) ? .35 : 0; break;
      }
      if (v > 0) out.push({ key, cv, t, v });
    }
  }
  if (m.uid === 'saruman' && G.sides.evil.key === 'WH') {
    const sd = G.sides.evil.voice, enemyAfter = G.priority === side;
    const reach = en.some(e => fr.some(f => x.edge(e, f) <= x.S(e).mv + 1));
    if (!sd.gale && enemyAfter && en.some(e => fr.some(f => x.edge(e, f) <= 14))) out.push({ voice: 'gale', v: reach ? 2.2 : 1 });
    if (!sd.thunder && enemyAfter && reach) out.push({ voice: 'thunder', v: 1.8 });
    if (!sd.lightning) { const p = lightningPoint(); if (p) out.push({ voice: 'lightning', v: p.score }); }
  }
  return out;
}
async function castFor(m, side, noVoice) {
  const x = E(), n = m.st.cast || 0;
  await castOnce(m, side, noVoice);
  if (m.alive && (m.st.cast || 0) > n && x.castable(m, true) === 'ok') await castOnce(m, side, noVoice);   // the Necromancer may cast two powers
}
async function castOnce(m, side, noVoice) {
  const x = E();
  if (x.castable(m, true) !== 'ok' && !x.canScreech(m)) return;
  if (onEnemySupply(m, side)) return;
  const opts = spellOptions(m, side).filter(o => !(noVoice && o.voice)); if (!opts.length) return;
  // Screech of the Nazgûl: a Transfix on a 6 that costs no Will, for a target that is worth it
  if (x.canScreech(m)) { const t = opts.filter(o => o.key === 'transfix').sort((a, b) => b.v - a.v)[0]; if (t && t.v > .5) return void await x.screech(m, t.t); }
  if (x.castable(m, true) !== 'ok') return;
  const willNow = x.castWill(m);   // a Ringwraith never spends its last Will point
  const dear = .25 * Math.min(1, 5 / Math.max(1, willNow)), free = x.potency(m), most = free ? (willNow >= 14 ? 2 : 0) : willNow >= 12 ? 3 : willNow >= 8 ? 2 : 0;   // with Will to spare a dice costs little
  let best = null;
  for (const o of opts) {
    if (o.voice) { const sc = o.v * W(side, 'magic'); if (!best || sc > best.sc) best = Object.assign({ sc }, o); continue; }
    if (willNow < 1) continue;
    const nd = m.fx.hchannel ? 1 : Math.min(willNow, Math.max(most, o.cv >= 5 ? 2 : 1)), p = m.fx.hchannel ? 1 : 1 - (1 - (7 - o.cv) / 6) ** (nd + free);
    const sc = o.v * p * W(side, 'magic') - nd * dear;
    if (!best || sc > best.sc) best = Object.assign({ sc, nd }, o);
  }
  if (!best || best.sc < (willNow >= 8 ? .15 : .35)) return;
  if (!await x.beginActivation(m)) return;
  if (best.voice) return x.voiceStart(m, best.voice);
  await x.castResolve(m, best.key, best.cv, best.nd, best.t);
}
/* Wood Elf Sentinel: pick a song */
async function singFor(m, side) {
  const x = E(), G = x.G, en = x.foesOf(side), fr = x.alive(side);
  let best = null;
  const near = en.filter(e => fr.some(f => x.edge(e, f) <= x.S(e).mv + 1));
  if (near.length >= 2) { const n = fr.filter(o => x.edge(o, m) <= 3).length + 1; best = { k: 'lay', t: m, v: .4 * n }; }
  for (const e of en) {
    if (x.engaged(e) || x.edge(m, e) > 12 || !x.canSee(m, e)) continue;
    const pFail = Math.max(0, Math.min(1, (x.S(e).i - 1) / 12)), v = pFail * value(e, side) * .35 * (near.includes(e) ? 1.5 : .6);
    if (!best || v > best.v) best = { k: 'madrigal', t: e, v };
  }
  const shaky = fr.filter(o => x.isHero(o) && x.edge(m, o) <= 12 && en.some(e => x.terrorOf(e, o)));
  if (shaky.length && (!best || best.v < 1)) best = { k: 'hymn', t: shaky[0], v: 1 };
  if (!best || best.v < .5) return;
  if (!await x.beginActivation(m)) return;
  await x.singSong(m, best.k, best.t);
}
function lightningPoint() {
  const x = E(), G = x.G, en = x.alive('good'), fr = x.alive('evil');
  let best = null;
  const pts = en.map(e => [e.x, e.z]);
  for (let i = 0; i < en.length; i++) for (let j = i + 1; j < en.length; j++) if (x.cdist(en[i], en[j]) < 3.5) pts.push([(en[i].x + en[j].x) / 2, (en[i].z + en[j].z) / 2]);
  for (const [px, pz] of pts) {
    if (fr.some(o => Math.hypot(o.x - px, o.z - pz) - o.r < 12)) continue;
    let sc = 0; for (const o of x.alive()) if (Math.hypot(o.x - px, o.z - pz) - o.r <= 2) sc += (o.side === 'good' ? 1 : -2) * pW(6, x.partD(o, 'rider')) * value(o, 'evil') / Math.max(1, o.w);
    if (!best || sc > best.score) best = { x: px, z: pz, score: sc };
  }
  return best && best.score > 1 ? best : null;
}

/* ---------- move phase ---------- */
async function movePhase(side) {
  const x = E(), G = x.G, pause = () => x.sleep(x.FAST ? 0 : 280);
  if (G.mv.sub === 'heroic') {
    const h = G.models[G.mv.hero];
    await activate(h, side, true); await pause();
    for (const o of x.alive(side).filter(o => o.st.withMe === h.id)) { await activate(o, side, true); await pause(); }
    return;
  }
  // Reconnoitre, or with an Artefact: whoever can walk off by the enemy's edge does so first
  for (const m of x.alive(side)) if (x.exitSpot(m)) { await x.exitTable(m, true); await pause(); }
  // Durbûrz's Will, when a mass of Goblins is just out of reach
  for (const m of x.alive(side)) if (x.canWill(m) && window.AI.will(m)) { await x.durburzWill(m); await pause(); }
  // Broken Mind (Denethor): send him at his own men when that is a good Charge; if not, he is left standing and may be attacked
  for (const m of x.G.models.filter(x.canTake)) {
    x.lend(m); const c = bestCharge(m, side);
    if (c && c.v > 0) { await x.doCharge(m, c.e, true); if (!m.st.act) m.st.act = 2; await pause(); }
    if (m.lent && !m.st.charged) x.giveBack(m);
  }
  // casters first
  // (a whole activation: a spell, the move, and if nothing was cast yet, a spell or Voice from the new spot)
  for (const m of x.alive(side).filter(m => x.U(m).powers)) { if (!x.canActivate(m, true)) { await activate(m, side, true); await pause(); } }
  // War Beasts before the men on foot: nobody of their own is in the way yet
  for (const m of x.alive(side).filter(m => x.flag(m, 'chariot'))) { if (!x.canActivate(m, true)) { await driveChariot(m); await pause(); } }
  for (const m of x.alive(side).filter(m => x.flag(m, 'warBeast'))) { if (!x.canActivate(m, true)) { await activate(m, side, true); await pause(); } }
  // Beorn and Grimbeorn first: they change into Bears before they charge or move (Skin-changer)
  for (const m of x.alive(side).filter(m => x.flag(m, 'skinChanger') && wantForm(m))) { if (!x.canActivate(m, true)) { await activate(m, side, true); await pause(); } }
  // Shank before his Snow Troll, when it has somebody to charge: he calls the Beast at the start of his Activation
  for (const m of x.alive(side).filter(m => x.flag(m, 'callBeast') && x.will(m) > 0)) { const t = x.calledBeast(m); if (t && !x.canActivate(m, true) && x.chargeable(t).length && await x.beginActivation(m)) { await pause(); await activate(m, side, true); await pause(); } }
  // then the most valuable charges, one by one
  for (let k = 0; k < 40; k++) {
    let pickM = null, pickC = null;
    const may = x.alive(side).filter(m => !((x.canActivate(m, true) && G.cur !== m.id) || m.st.moved || m.prone || m.st.aiTried || m.traitor || keepCrew(m)));
    if (skill('combat')) { pickC = pickCharge(may, side, W(side, 'chargeMin')); pickM = pickC && pickC.m; }
    else for (const m of may) {
      const c = bestCharge(m, side); if (c && c.v > W(side, 'chargeMin') && (!pickC || c.v > pickC.v)) { pickM = m; pickC = c; }
    }
    if (!pickM) break;
    pickM.st.aiTried = 1;
    await x.doCharge(pickM, pickC.e, true, pickC.pref || undefined); await followUp(pickM, side); await pause();
    if (!pickM.st.act) pickM.st.act = 2;
  }
  for (const c of x.alive(side).filter(x.isCharge)) { await haulCharge(c, side); await pause(); }
  // Flói names an enemy (Loremaster) once the charges are made and it shows who will be struck or shot
  for (const m of x.alive(side).filter(x.canLore)) { const t = loreChoice(m, side); if (t && await x.beginActivation(m)) { x.loremaster(m, t); await pause(); } }
  // then everyone else: heroes, fighters, spears last, archers last
  // A model boxed in by its own side (say the Balrog with Goblins all round it) waits until they have
  // moved out of the way, then gets a second go, instead of standing still all turn.
  const beats = m => +!!(m.st.drum && m.fx.hmarch);   // the drummer before those who march to his drum
  const order = x.alive(side).filter(m => !x.canActivate(m, true) || G.cur === m.id).sort((a, b) => beats(b) - beats(a) || rank(a) - rank(b));
  const later = [];
  for (const m of order) {
    if (x.canActivate(m, true) && G.cur !== m.id) continue;
    if (await activate(m, side, true, true) === 'later') { later.push(m); continue; }
    await pause();
  }
  for (const m of later) { if (x.canActivate(m, true) && G.cur !== m.id) continue; await activate(m, side, true); await pause(); }
}
/* Loremaster: the enemy worth the most to the friends within 6" of Flói who strike or shoot at it; null when it is not worth a Will point */
function loreChoice(m, side) {
  const x = E(), near = x.alive(side).filter(o => o === m || x.edge(o, m) <= 6); let best = null;
  for (const t of x.foesOf(side)) {
    if (x.loreTarget(m, t)) continue;
    const hits = near.reduce((s, o) => s + (x.touching(o, t) ? attacksOf(o, o.st.charged, [t]) * .5 : o.gear.missile && !x.engaged(o) && !x.engaged(t) && x.edge(o, t) <= MISSILES[o.gear.missile].r ? .4 : 0), 0);
    const v = hits / 6 * value(t, side) / Math.max(1, t.w) * (x.isHero(t) || x.isMonster(t) ? 1.5 : 1);
    if (v > .25 && (!best || v > best.v)) best = { t, v };
  }
  return best && best.t;
}
/* A War Beast must Trample: it pivots and then moves its full Move in a straight line, and terrain or whoever survives the Impact Hits stops it.
   Every direction is worked out as it will really go; the most promising ones also with the Trample after it, so that it does not walk itself
   fast among the trees. Returns the point to steer at. */
function steerBeast(b, side) {
  const x = E(), G = x.G, dist = x.moveBudget(b), [n0, str] = x.U(b).trample || [3, 6], hits = b.bup && b.bup.tusk ? 4 : n0;
  const foes = x.foesOf(side).filter(e => e.on == null && !e.engine); if (!foes.length) return null;
  const x0 = b.x, z0 = b.z, met = x.alive(x.other(side)).filter(o => x.touching(o, b)).map(o => o.id);
  const run = (ang, far, done) => {
    const p = x.tramplePath(b, ang, far, done); let v = 0, go = 1, ex = p.x, ez = p.z;
    for (const h of p.met) {
      const o = G.models[h.id];
      if (h.done || h.beast) { if (go >= .5) { ex = h.x; ez = h.z; } go = 0; break; }
      const wounds = hits * pW(str, x.partD(o, 'rider')), slain = Math.min(1, wounds / (o.w + o.F * .5)) ** 2;
      v += (o.side === side ? -1.3 : 1) * go * value(o, side) * Math.min(1, wounds / Math.max(1, o.w + o.F * .5));
      if (go >= .5 && go * slain < .5) { ex = h.x; ez = h.z; }
      go *= slain;
    }
    return { v, x: ex, z: ez };
  };
  const near = () => Math.min(...foes.map(e => x.edge(b, e)));
  const dirs = []; for (let k = 0; k < 36; k++) dirs.push(k / 36 * Math.PI * 2);
  for (const e of foes) if (x.edge(b, e) <= dist * 2) dirs.push(Math.atan2(e.x - x0, e.z - z0));
  let list = [], best = null;
  try {
    for (const a of dirs) {
      const t = run(a, dist, met); b.x = t.x; b.z = t.z;
      list.push({ a, x: t.x, z: t.z, v: t.v - near() * .12 + objValue(b, t.x, t.z, side) + noise(side) * .2 }); b.x = x0; b.z = z0;
    }
    list.sort((p, q) => q.v - p.v); list = list.filter((p, i) => list.findIndex(q => Math.hypot(p.x - q.x, p.z - q.z) < .5) === i).slice(0, 10);
    for (const c of list) {
      b.x = c.x; b.z = c.z; let next = -9;
      for (let k = 0; k < 18; k++) { const t = run(k / 18 * Math.PI * 2, x.S(b).mv, []); b.x = t.x; b.z = t.z; next = Math.max(next, t.v - near() * .12); b.x = c.x; b.z = c.z; }
      const v = c.v + next * .7; if (!best || v > best.v) best = { a: c.a, v };
    }
  } finally { b.x = x0; b.z = z0; }
  return { x: x0 + Math.sin(best.a) * 10, z: z0 + Math.cos(best.a) * 10 };
}
/* A Chariot: the way that hurts the enemy most. Every direction is driven as it will really go (chariotPath), at full length and half way; friends in the way
   and Obstacles count against it. A place also counts for how near the next drive can bring it to the enemy. With nothing to gain it stands still and turns: to where it
   can shoot and drive on from. */
async function driveChariot(c) {
  const x = E(), side = c.side; if (c.st.moved || (x.canActivate(c, true) && x.G.cur !== c.id)) return;
  const [n, str] = x.U(c).impact, foes = x.foesOf(side).filter(e => e.on == null && !e.engine), step = Math.PI / 12; if (!foes.length) return x.chariotTurn(c, c.x + Math.sin(c.rot), c.z + Math.cos(c.rot), { forAI: true, quiet: true });
  const x0 = c.x, z0 = c.z, r0 = c.rot, put = (px, pz, r) => { c.x = px; c.z = pz; c.rot = r; }, ways = x.driveField(c, (px, pz) => foes.some(e => Math.hypot(px - e.x, pz - e.z) < c.r + e.r + .8));
  const inRange = () => foes.filter(e => x.edge(c, e) <= 24 && x.inArc(c, e, 45)).length;
  const far = (px, pz) => { const w = ways(px, pz); return w >= 0 ? w : 40 + Math.min(...foes.map(e => Math.hypot(px - e.x, pz - e.z))); };
  // from this place with this facing: how far it is from the enemy after the next drive
  const ahead = () => { const px = c.x, pz = c.z, r = c.rot; return Math.min(far(px, pz), ...[-3, 0, 3].map(k => { const p = x.chariotPath(c, px + Math.sin(r + k * step) * 20, pz + Math.cos(r + k * step) * 20, true); return p.met.some(h => x.G.models[h.id].side !== side) ? 0 : far(p.x, p.z); })); };
  const place = () => Math.min(4, inRange()) * .15 - ahead() * .1 + objValue(c, c.x, c.z, side);
  const score = p => {
    let v = 0, go = 1, ex = p.x, ez = p.z, er = p.rot;
    for (const h of p.met) {
      const o = x.G.models[h.id], need = o.w + o.F * .5, wounds = n * pW(str, x.partD(o, 'rider')), slain = Math.min(1, wounds / need) ** 1.5;
      v += (o.side === side ? -1.6 : 1) * go * value(o, side) * Math.min(1, wounds / need);
      if (go >= .5 && go * slain < .5) {
        ex = h.x; ez = h.z; er = h.rot;
        if (o.side !== side) { const pack = foes.filter(e => e !== o && x.cdist(e, o) - e.r - o.r < 1.2).slice(0, 4), them = [o, ...pack]; v += (duelWin(x.S(c).a + 1, x.S(c).f, them.reduce((s, e) => s + x.S(e).a, 0), Math.max(...them.map(e => x.S(e).f))) - .45) * 3; }
      }
      go *= slain;
    }
    if (p.rough) v -= value(c, side) / c.wMax / 6;
    if (go > .5 && ['wall', 'low wall', 'ledge'].includes(p.why)) v -= 3 * pW(6, x.S(c).d) * value(c, side) / c.wMax;
    put(ex, ez, er); v += place(); put(x0, z0, r0);
    return v + noise(side) * .2;
  };
  let best = null, still = null;
  const tryAt = (tx, tz, through) => { const p = x.chariotPath(c, tx, tz, through); if (p.dist < .3) return; const v = score(p); if (!best || v > best.v) best = { v, tx, tz, through }; };
  try {
    for (const e of foes) if (x.edge(c, e) <= x.moveBudget(c) + 4) tryAt(e.x, e.z, true);
    for (let k = -6; k <= 6; k++) for (const d of [3, 6, 20]) { const a = r0 + k * step; tryAt(x0 + Math.sin(a) * d, z0 + Math.cos(a) * d, d === 20); }
    // standing still: every way it can face; a turn without driving counts as .4 lost
    for (let k = 0; k < 12; k++) { put(x0, z0, r0 + k * Math.PI / 6); const v = place() - .4; if (!still || v > still.v) still = { v, tx: x0 + Math.sin(c.rot) * 10, tz: z0 + Math.cos(c.rot) * 10 }; }
  } finally { put(x0, z0, r0); }
  if (!best || still.v > best.v) return x.chariotTurn(c, still.tx, still.tz, { forAI: true, quiet: true });
  return x.chariotCharge(c, best.tx, best.tz, { forAI: true, quiet: true, through: best.through });
}
/* Skin-changer: the NPC fights as a Bear (F7-8, S8, D8, Terror, Monstrous Charge, Crushing Strength, Move 8") and stays one */
/* the crew of a Siege Engine stay in base contact with it while it stands */
function keepCrew(m) {
  if (m.demo != null) return withCharge(m);
  const x = E(); if (m.gunOf != null) return keepGunner(m); if (m.siegeOf == null) return false; const e = x.G.models[m.siegeOf]; return !!(e && e.alive && x.edge(m, e) <= .1);
}
/* a Demolition Team stays with its Charge as long as there is one, and someone with a torch to light it */
function withCharge(m) {
  const x = E(), c = x.G.models[m.demo];
  return !!(c && c.alive && x.edge(m, c) <= 8 && x.alive(m.side).some(o => x.flag(o, 'torch') && o.demo === c.id));
}
/* the Demolition Charge goes to where it hurts the enemy most, or at least closer to where they stand thickest: two carriers together, or one alone. Then the
   Berserker with the torch goes to stand against it */
async function haulCharge(c, side) {
  const x = E(), G = x.G, foes = x.foesOf(side).filter(e => e.on == null && !e.engine);
  const team = x.alive(side).filter(m => m.demo === c.id && !x.engaged(m)), torch = team.find(m => x.flag(m, 'torch')); if (!torch || !foes.length) return;
  const hands = team.filter(m => m !== torch && x.lugCharges(m).includes(c)), pair = hands.filter(m => x.edge(m, c) <= .06).slice(0, 2);
  const ms = pair.length === 2 ? pair : hands.length ? hands.slice(0, 1) : x.lugCharges(torch).includes(c) ? [torch] : [];
  if (ms.length) {
    // the enemy who has the most of his own around him, and is not too far off
    const crowd = e => foes.reduce((s, o) => s + (x.edge(o, e) <= 2.5 ? value(o, side) : 0), 0), aim = foes.map(e => ({ e, v: crowd(e) - x.edge(c, e) * .35 })).reduce((a, b) => b.v > a.v ? b : a).e;
    const far = ms.length > 1 ? x.moveBudget(ms[0]) + 1 : x.moveBudget(ms[0]) / 2 + 1, worth = (px, pz) => (x.blastCounts(c, px, pz) ? Math.max(0, blastValue(c, side, px, pz)) * 1.5 : 0) - Math.hypot(px - aim.x, pz - aim.z) * .5
      - Math.max(0, Math.hypot(px - torch.x, pz - torch.z) - x.moveBudget(torch)) * .7;   // not further off than the torch can follow
    const spots = [], here = worth(c.x, c.z);
    for (const r of [1, .7, .4]) for (let k = 0; k < 24; k++) { const px = c.x + Math.sin(k * Math.PI / 12) * far * r, pz = c.z + Math.cos(k * Math.PI / 12) * far * r; spots.push({ px, pz, v: worth(px, pz) }); }
    spots.sort((a, b) => b.v - a.v);
    // the best place where the torch can stand against it this turn too; without one it only goes on while no enemy is near
    const lit = p => {
      if (ms[0] === torch) return true;
      const all = [c, ...ms], was = all.map(o => [o.x, o.z]), d = c.r + torch.r + .02, bud = x.moveBudget(torch);
      [c.x, c.z] = [p.px, p.pz]; for (const s of p.spots) { s.m.x = s.x; s.m.z = s.z; } G.ver++;
      try {
        for (let k = 0; k < 12; k++) { const px = c.x + Math.sin(k * Math.PI / 6) * d, pz = c.z + Math.cos(k * Math.PI / 6) * d; if (Math.hypot(px - torch.x, pz - torch.z) > bud) continue; const w = x.findPath(torch, px, pz, 'move'); if (!w.err && w.cost <= bud) return true; }
        return false;
      } finally { all.forEach((o, i) => { [o.x, o.z] = was[i]; }); G.ver++; }
    };
    let go = null, n = 0;
    for (const s of spots) {
      if (s.v <= here + .3 || n >= 20) break;
      const p = x.lugPlan(c, ms, s.px, s.pz); if (p.err) continue; n++;
      if (lit(Object.assign(s, p))) { go = s; break; }
      if (!go && !foes.some(e => Math.hypot(e.x - s.px, e.z - s.pz) - e.r - c.r < 7)) go = s;
    }
    if (go) await x.doLug(c, ms, go.px, go.pz, true);
  }
  if (!c.alive || !torch.alive || x.edge(torch, c) <= .06 || (x.canActivate(torch, true) && G.cur !== torch.id) || torch.st.moved || torch.prone) return;
  await walkTo(torch, c);
}
/* along the way to a place against c, as far as his Move goes */
async function walkTo(m, c) {
  const x = E(), bud = x.moveBudget(m), a0 = Math.atan2(m.x - c.x, m.z - c.z), d = c.r + m.r + .02; let way = null;
  for (let k = 0; k < 12; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 6, p = x.findPath(m, c.x + Math.sin(a) * d, c.z + Math.cos(a) * d, 'move');
    if (!p.err && (!way || p.cost < way.cost - .1)) way = p;
  }
  if (!way) return;
  for (let go = Math.min(bud, way.cost); go > .5 || go === way.cost; go -= .5) {
    let left = go / way.cost * x.polyLen(way.pts), i = 1, [px, pz] = way.pts[0];
    for (; i < way.pts.length && left > 0; i++) { const [qx, qz] = way.pts[i], L = Math.hypot(qx - px, qz - pz), k = Math.min(1, left / (L || 1)); px += (qx - px) * k; pz += (qz - pz) * k; left -= L; }
    const p = x.findPath(m, px, pz, 'move'); if (!p.err && p.cost <= bud + 1e-6) return x.doMove(m, px, pz, true);
  }
}
/* a Hero with a Windlance of his own (Girion) stays with it while it has someone to shoot at and no enemy is near him; then he goes to lead his men */
function keepGunner(m) {
  const x = E(), e = x.G.models[m.gunOf], foes = x.foesOf(m.side).filter(o => o.on == null && !o.engine);
  if (!(e && e.alive && x.edge(m, e) <= .1) || foes.some(o => x.edge(o, m) <= 8)) return false;
  return foes.some(o => { const err = x.siegeInfo(e, o).err; return !err || (x.G.turn <= 2 && err === 'a friend is in the way'); });
}
function wantForm(m) { const x = E(), u = x.U(m); return !!(x.flag(m, 'skinChanger') && u.form && UNITS[u.form].kw.includes('Bear')); }
function rank(m) { const x = E(); if (x.flag(m, 'dubiousCounsel')) return -1; if (x.flag(m, 'lifeGuard')) return .5; if (x.isHero(m)) return 0; if (m.gear.missile && MISSILES[m.gear.missile].bow) return 3; if (m.gear.spear) return 2; return 1; }
/* the throw before a charge has slain its target: charge someone else, or walk on, with the Move that is left */
async function followUp(m, side) {
  const x = E(); if (!m.alive || !(m.st.threw || m.st.rode) || m.st.moved || x.G.cur !== m.id || x.engaged(m)) return;
  const c = bestCharge(m, side); if (c && c.v > W(side, 'chargeMin')) { const left = x.moveBudget(m); await x.doCharge(m, c.e, true); if (m.st.rode && !m.st.moved && x.moveBudget(m) < left - .01) return followUp(m, side); }   // Majestic Steed: the Great Elk may ride on again
  else { const mv = bestMove(m, side); if (!mv.stay) await x.doMove(m, mv.x, mv.z, true); else await x.stopAndStrafe(m); }
  x.finishActivation(m);
}
/* Gríma among the enemy: he shadows their Hero with the most Might, within 6" (Heroic Actions then cost twice as much), and never gives himself away */
async function traitorMove(m, side) {
  const x = E(), hs = x.alive(x.other(side)).filter(o => x.isHero(o) && x.might(o) > 0).sort((a, b) => x.might(b) - x.might(a) || x.edge(m, a) - x.edge(m, b));
  const t = hs[0];
  if (t && !m.st.moved && x.edge(m, t) > 3) {
    const bud = x.moveBudget(m), a0 = Math.atan2(m.x - t.x, m.z - t.z);
    let best = null;
    for (const d of [2, 4, 6, 9, 13, 18]) for (let k = 0; k < 9; k++) {
      const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .4, R = t.r + m.r + d, cx = t.x + Math.sin(a) * R, cz = t.z + Math.cos(a) * R;
      if (Math.hypot(cx - m.x, cz - m.z) > bud || (best && best.d <= d) || x.blockedAt(cx, cz, m)) continue;
      const p = x.findPath(m, cx, cz, 'move'); if (!p.err && p.cost <= bud + 1e-6) best = { d, x: cx, z: cz };
    }
    if (best && best.d < x.edge(m, t)) await x.doMove(m, best.x, best.z, true);
  }
  if (!m.st.moved) await x.beginActivation(m);
  x.finishActivation(m);
}
async function activate(m, side, allowCharge, mayWait) {
  const x = E(), G = x.G;
  if (m.traitor && m.alive && !m.prone && !x.canActivate(m, true)) return traitorMove(m, side);
  if (!m.alive || (x.canActivate(m, true) && G.cur !== m.id)) return;
  if (x.flag(m, 'chariot')) {   // a Wizard on it uses a power before the drive, or after it
    if (!x.U(m).powers) return driveChariot(m);
    if (!m.st.cast) await castFor(m, side, true);
    if (!m.alive || (x.canActivate(m, true) && G.cur !== m.id)) return;
    await driveChariot(m); if (m.alive && x.flag(m, 'chariot') && !m.st.cast && G.cur === m.id) await castFor(m, side);
    x.finishActivation(m); return;
  }
  if (x.flag(m, 'warBeast')) { const p = !m.st.moved && steerBeast(m, side); if (p) await x.doMove(m, p.x, p.z, true); return; }
  if (x.U(m).powers && !x.castDone(m)) await castFor(m, side, true);
  if (!m.alive || (x.canActivate(m, true) && G.cur !== m.id)) return;
  if (x.flag(m, 'song') && !m.st.sang && x.canSing(m)) await singFor(m, side);
  if (!m.alive || (x.canActivate(m, true) && G.cur !== m.id)) return;
  await x.npcStash(m); await x.npcEat(m);   // the Three Trolls
  if (x.canDragonFire(m) && AI.dragonFire(m)) await x.dragonFire(m);
  if (wantForm(m) && x.canChangeForm(m)) { await x.changeForm(m); if (!m.alive) return; }
  if (m.prone && !x.stoicStand(m)) { await x.standUp(m, true); if (!m.alive) return; }
  // siege crew stay with their engine to push or fire it
  if (keepCrew(m)) { if (await x.beginActivation(m)) x.finishActivation(m); return; }
  // Mindless Killers: the Intelligence Test comes first; a failed one ends the Activation or forces a charge
  if (x.mindlessTest(m) && !m.st.act && !await x.beginActivation(m)) return;
  // Berserk: Beorn the Bear charges whenever he can, the best charge he has
  if (allowCharge && !m.st.moved && x.berserkTarget(m)) { const c = bestCharge(m, side); await x.doCharge(m, c ? c.e : x.berserkTarget(m), true); x.finishActivation(m); return; }
  if (m.ablaze && !m.st.moved && !x.engaged(m)) { const c = allowCharge && bestCharge(m, side); if (!c || c.v < 1.5) { await x.smother(m, true); return; } }
  if (allowCharge && !m.st.moved) { const c = bestCharge(m, side); if (c && c.v > W(side, 'chargeMin')) { await x.doCharge(m, c.e, true, c.pref || undefined); await followUp(m, side); x.finishActivation(m); return; } }
  if (!m.st.moved && await fireMove(m, side)) { x.finishActivation(m); return; }
  if (!m.st.moved) {
    const mv = bestMove(m, side);
    if (mayWait && mv.held && G.cur !== m.id) return 'later';
    if (!mv.stay) await x.doMove(m, mv.x, mv.z, true);
    else if (await x.beginActivation(m)) { }
  }
  if (m.alive && x.fireOK && x.fireOK(m)) await x.getFire(m);
  // a caster that found nothing worth casting before moving tries again from its new spot
  if (m.alive && x.U(m).powers && !x.castDone(m) && x.G.cur === m.id) await castFor(m, side);
  await searchFor(m); await freeArt(m);
  if (m.alive && x.G.cur === m.id) await x.npcEat(m);
  x.finishActivation(m);
}

/* "Get a fire going": Uglúk walks into base contact with the nearest objective he can reach and claims it */
async function fireMove(m, side) {
  const x = E(), G = x.G;
  if (m.uid !== 'ugluk' || G.sides[side].fire != null || G.sides[side].key !== 'US' || x.engaged(m)) return false;
  const budget = x.moveBudget(m), objs = (G.obj || []).filter(o => o.kind === 'obj').sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z));
  for (const o of objs) {
    const d = Math.hypot(o.x - m.x, o.z - m.z); if (d - o.r - m.r > budget) break;
    for (let k = 0; k < 12; k++) {
      const a = Math.atan2(m.x - o.x, m.z - o.z) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .5, rr = o.r + m.r + .05;
      const cx = o.x + Math.sin(a) * rr, cz = o.z + Math.cos(a) * rr;
      if (x.blockedAt(cx, cz, m) || x.endTether(m, cx, cz)) continue;
      const p = x.findPath(m, cx, cz, 'move'); if (p.err || p.cost > budget + 1e-6) continue;
      if (!await x.doMove(m, cx, cz, true)) return false;
      if (x.fireOK(m)) await x.getFire(m);
      return true;
    }
  }
  return false;
}

/* ---------- shoot phase ---------- */
async function shootPhase(side) {
  const x = E(), pause = () => x.sleep(x.FAST ? 0 : 260);
  for (const m of x.alive(side)) {
    if (onEnemySupply(m, side)) continue; // shooting would spoil the burning
    for (let k = 0; k < 12; k++) {
      // Lurtz may still throw his shield when the bow cannot shoot (say, after moving more than half)
      if (x.canShoot(m) && x.shieldShootable && x.shieldShootable(m)) x.aimShield(m, true);
      // a second missile weapon (throwing weapons beside a crossbow): used when the first cannot shoot or has nobody in range
      if (m.gear.missile2 && !(m.st.shots > 0)) {
        const can = () => !x.canShoot(m) && x.foesOf(side).some(e => x.edge(m, e) <= MISSILES[m.gear.missile].r && !x.shotInfo(m, e).err), swap = () => { const g = m.gear; [g.missile, g.missile2] = [g.missile2, g.missile]; };
        if (!can()) { swap(); if (!can()) swap(); }
      }
      if (x.canShoot(m)) break;
      let best = null;
      for (const e of x.foesOf(side)) {
        const Wm = MISSILES[m.gear.missile]; if (x.edge(m, e) > Wm.r) continue;
        const info = x.shotInfo(m, e); if (info.err) continue;
        const { need, only6 } = x.shootNeed(m, e);
        const pHit = only6 ? 1 / 6 : (7 - Math.min(6, need)) / 6;
        const pass = .5 ** (info.l.pieces.length + info.inway.length);
        // webs do not Wound: a Paralysed model is out of the battle until someone rolls a 6, and falls easily to whoever fights it
        const hurts = o => Wm.web ? (o.paralysed || o.engine ? 0 : o.F > 0 ? .2 : .5) * Math.max(1, o.w) : pW(Wm.s, x.partD(o, 'rider'), x.nightMod(o));
        let v = pHit * pass * hurts(e) * value(e, side) / Math.max(1, e.w);
        if ((m.engine && !x.U(m).engine.rapid) || x.flag(m, 'catapult')) {   // a Siege Engine: a Battlefield Target that is wounded is slain outright, and the Area Effect hits all round it
          const st = x.flag(e, 'warBeast') || x.flag(e, 'colossal') || (e.engine && x.U(e).engine.large);
          v = pHit * pW(Wm.s, x.partD(e, 'rider')) * value(e, side) / (st ? Math.max(1, e.w / 2) : 1);
          if (x.U(m).engine.area && !st) v += x.alive().filter(o => o !== e && x.edge(o, e) <= 2).reduce((t, o) => t + (o.side === side ? -1.2 : .5) * pW(5, x.partD(o, 'rider')) * value(o, side) / Math.max(1, o.w), 0) * pHit;
        }
        // a friend who may be hit instead: one in the way, or one in the fight that is shot into
        const own = o => hurts(o) * value(o, side) / Math.max(1, o.w);
        if (info.eng) v = v * .45 - .5 * pHit * pass * Math.max(0, ...x.alive(side).filter(o => o !== m && x.touching(o, e)).map(own));
        if (info.inway.some(o => o.side === side)) v -= Math.max(.3, pHit * .5 * Math.max(...info.inway.filter(o => o.side === side).map(own)));
        if (Wm.breath) { // a gout of fire: count everyone within 2" of the target, and never burn yourself
          const near = x.G.models.filter(o => o.alive && o !== e && x.edge(o, e) <= 2);
          // a model in the way may catch the fire instead: never risk the shooter or friends there either
          const risky = [e].concat(info.inway).some(h => x.G.models.some(o => o.alive && o !== h && (o === m || o.side === side) && x.edge(o, h) <= 2));
          if (risky) continue;
          const hurt = o => Wm.breath === 'smaug' ? pW(10, x.partD(o, 'rider')) * value(o, side) / Math.max(1, o.w) : .35 * value(o, side) / Math.max(1, o.w);
          v += near.reduce((s, o) => s + (x.flag(o, 'fireImmune') ? 0 : (o.side === side ? -1.3 : 1) * hurt(o)) * pHit * pass, 0);
          if (info.eng) v -= .15;
        }
        if (!best || v > best.v) best = { e, v };
      }
      // Lurtz: the shield (6", S4, To Hit re-rolled, knocks a 25mm model Prone) instead of the bow, when it does more
      if (x.shieldReady && x.shieldReady(m)) {
        x.aimShield(m, true); let sb = null;
        for (const e of x.foesOf(side)) {
          if (x.edge(m, e) > 6) continue; const info = x.shotInfo(m, e); if (info.err) continue;
          const { need, only6 } = x.shootNeed(m, e), p1 = only6 ? 1 / 6 : (7 - Math.min(6, need)) / 6, pHit = 1 - (1 - p1) * (1 - p1);
          let v = pHit * .5 ** (info.l.pieces.length + info.inway.length) * (pW(4, x.partD(e, 'rider')) * value(e, side) / Math.max(1, e.w) + (x.isCav(e) ? 0 : .35 * value(e, side) / 4));
          if (info.eng) v *= .45;
          if (!sb || v > sb.v) sb = { e, v };
        }
        x.aimShield(m, false); const bowOK = !x.canShoot(m);
        if (sb && (bowOK ? sb.v > (best ? best.v : 0) * 1.3 && sb.v > .15 : sb.v > .02)) { x.aimShield(m, true); best = sb; }
        else if (!bowOK) best = null;
      }
      if (!best || best.v < .02) break;
      await x.doShoot(m, best.e); await pause();
    }
  }
}

/* ---------- fight phase ---------- */
function combatOptions(side, ours, theirs, f) {
  const x = E(), out = {};
  const aD = ours.reduce((s, o) => s + attacksOf(o, o.st.charged, theirs), 0), bD = theirs.reduce((s, o) => s + attacksOf(o, o.st.charged, ours), 0);
  const fa = fightOf(ours, theirs), fb = fightOf(theirs, ours);
  const pWin = duelWin(aD, fa, bD, fb);
  const foeD = Math.min(...theirs.map(o => x.partD(o, 'rider')));
  for (const m of ours) {
    const t = x.mType(m);
    if (t === 'hah' && m.gear.grasper) { /* Dwalin: the extra Attack of Grasper & Keeper is worth more than +1 To Wound */ }
    else if (t === 'hah' && x.freeTwoHanded(m)) out['two' + m.id] = true; // Burly, Protect the Young: two-handed costs nothing on the Duel roll
    else if (t === 'hah' && !x.U(m).flags.bane && theirs.some(o => x.kwHas(o, x.baneOf(m)))) { }   // Aragorn's Elven dagger does D3 Wounds to an Uruk-hai: he keeps to one hand
    else if (t === 'hah' && pWin > .62 && (pW(strengthOf(m), foeD) < .5 || (x.flag(m, 'berserkerBlade') && theirs.length > x.S(m).a))) out['two' + m.id] = true;   // Berserker Blade: two-handed he strikes every enemy around him
    if (t === 'gimli' && pW(x.S(m).s, foeD) <= 1 / 3) out['gim' + m.id] = '2h';
    if (x.flag(m, 'unhinged') && m.st.charged && pWin >= .5) out['unh' + m.id] = true;
    // Reckless Fighter: -1 Defence, +1 Strength, when the extra Strength wounds more easily and the foes find him no easier to wound
    if (x.flag(m, 'reckless')) { const st = x.S(m), foeS = Math.max(0, ...theirs.map(o => x.S(o).s)); if (pW(st.s + 1, foeD) > pW(st.s, foeD) && (pWin > .5 || pW(foeS, st.d - 1) <= pW(foeS, st.d))) out['reck' + m.id] = true; }
    // The King's Axemen: the extra Strength against the D3 Defence, when he is likely to win
    if (x.axemenNear(m) && pWin > .6 && pW(strengthOf(m) + 1, foeD) > pW(strengthOf(m), foeD)) out['axe' + m.id] = true;
    // Elven glaive: the extra Attack for the Strikes when he should win the Duel anyway, or the sword in two hands against heavy armour
    if (x.glaiveFree(m, f)) { out['gla' + m.id] = out['two' + m.id] ? '2h' : pWin > .62 ? 'strikes' : 'duel'; delete out['two' + m.id]; }
    if (t === 'twin') out['twin' + m.id] = pWin < .3 && bD >= aD + 2 ? 'parry' : pW(x.S(m).s, foeD) <= 1 / 3 && pWin > .55 ? 'hah' : 'three';
  }
  const canShield = ours.every(m => (m.gear.shield || x.U(m).shieldBase || m.gear.lightShield || m.gear.woodSpear || (x.flag(m, 'pikeShield') && m.gear.pike) || (x.flag(m, 'knifeShield') && !m.st.knivesOut)) && !x.isCav(m));
  // Knife Mastery: Shielding costs an Elf his extra Attacks for being outnumbered, so it has to give more dice than those
  const knives = ours.reduce((s, m) => s + (x.flag(m, 'knifeShield') && m.st.blades || 0), 0);
  if (canShield && 2 * (aD - knives) > aD && pWin < W(side, 'shield') && bD >= aD + 2) out['shield_' + side] = true;
  return out;
}
/* Might in a Duel: what is won and what is saved by turning the Duel round, against what the Might points are worth */
function duelMightWorth(side, D) {
  const x = E(), foe = x.other(side), G = x.G, live = s => D.f[s].map(i => G.models[i]).filter(m => m.alive);
  const ob = x.best(D, foe), target = ob + (x.topF(D, side) > x.topF(D, foe) ? 0 : 1); if (target > 6) return false;
  const ours = live(side), theirs = live(foe); if (!ours.length || !theirs.length) return false;
  const ch = m => !!m.st.charged, sup = s => D.f.sup[s].filter(i => G.models[i].alive).length, shut = s => !!(D.shielding && D.shielding[s]);
  const trapped = (l) => new Set(l.filter(m => x.wouldBeTrapped(m, D.f) || m.prone).map(m => m.id));
  const gain = shut(side) ? 0 : strikesWorth(ours, theirs, side, ch, trapped(theirs), sup(side)), loss = shut(foe) ? 0 : strikesWorth(theirs, ours, side, ch, trapped(ours), sup(foe));
  let best = null;
  for (const h of ours.concat(D.f.sup[side].map(i => G.models[i])).filter(m => m.alive && x.isHero(m) && x.might(m) > 0)) {
    const own = D.dice[side].filter(d => d.mid === h.id && !d.seb); if (!own.length) continue;
    const top = own.reduce((a, b) => a.v >= b.v ? a : b), need = target - top.v; if (need <= 0 || need > x.might(h)) continue;
    // the last points are worth more: they decide the next Heroic Move or the next Duel
    const left = x.might(h) - need, price = need * .8 * W(side, 'mightKeep') + (left < 1 ? .5 : 0);
    const v = gain * W(side, 'charge') / 1.3 + loss * 1.1 - price * (h.w <= 1 && loss > 3 ? .5 : 1);
    if (v > 0 && (!best || v > best.v)) best = { h, top, need, v };
  }
  if (!best) return false;
  best.top.v += best.need; best.top.might = (best.top.might || 0) + best.need; x.spendMight(best.h, best.need);
  return true;
}
function duelMight(side, D) {
  if (skill('rash') && Math.random() < .5) return false;
  if (skill('might')) return duelMightWorth(side, D);
  const x = E(), foe = x.other(side);
  const ob = x.best(D, foe), fOurs = x.topF(D, side), fTheirs = x.topF(D, foe);
  const target = ob + (fOurs > fTheirs ? 0 : 1); if (target > 6) return false;
  const heroes = D.f[side].concat(D.f.sup[side]).map(i => x.G.models[i]).filter(m => m.alive && x.isHero(m) && x.might(m) > 0);
  let best = null;
  for (const h of heroes) {
    const own = D.dice[side].filter(d => d.mid === h.id && !d.seb); if (!own.length) continue;
    const top = own.reduce((a, b) => a.v >= b.v ? a : b), need = target - top.v;
    if (need <= 0 || need > x.might(h)) continue;
    const reserve = Math.round(W(side, 'mightKeep') * .6);
    const worth = need <= x.might(h) - reserve || h.w <= 1 || D.f[foe].some(i => x.isHero(x.G.models[i]));
    if (worth && (!best || need < best.need)) best = { h, top, need };
  }
  if (!best) return false;
  best.top.v += best.need; best.top.might = (best.top.might || 0) + best.need; x.spendMight(best.h, best.need);
  return true;
}

/* ---------- Heroic Actions, weighed ---------- */
/* what a Might point is worth to this Hero: the last one more than the first */
const mightPrice = m => W(m.side, 'mightKeep') * .9 + (E().might(m) <= 1 ? .4 : 0);
/* what a Heroic Action adds to the Combat this Hero is in, in the same measure as combatWorth: { h, v } or null */
function fightHeroic(m, side, opts, f, taken) {
  const x = E(), G = x.G, foe = x.other(side), live = s => f[s].map(i => G.models[i]).filter(o => o.alive), ours = live(side), theirs = live(foe); if (!ours.length || !theirs.length) return null;
  const ch = o => !!o.st.charged, sup = f.sup[side].length, foeSup = f.sup[foe].length, trap = new Set(theirs.filter(t => x.wouldBeTrapped(t, f)).map(t => t.id)), ourTrap = new Set(ours.filter(t => x.wouldBeTrapped(t, f)).map(t => t.id));
  const base = combatWorth(side, ours, theirs, { sup, foeSup, charged: ch, trap, ourTrap }), a = duelDice(ours, theirs, side, ch, sup), b = duelDice(theirs, ours, foe, ch, foeSup), fa = fightOf(ours, theirs), fb = fightOf(theirs, ours);
  const k1 = W(side, 'charge') / 1.3, k2 = W(side, 'risk') / .9, worth = (p, g, l) => k1 * p * g - k2 * (1 - p) * l; let best = null;
  const add = (h, v) => { if (opts.includes(h) && (!best || v > best.v)) best = { h, v }; };
  if (!taken.has(f)) add('Heroic Strike', worth(duelWin(a, Math.max(fa, x.S(m).f + 2), b, fb + (theirs.some(t => x.isHero(t) && x.might(t) > 0) ? 1 : 0)), base.gain, base.loss) - base.v);
  const S0 = strengthOf(m), n = attacksOf(m, ch(m), theirs), up = Math.max(...theirs.map(t => (slayP(t, n * pW(Math.min(10, S0 + 2), x.partD(t, 'rider'))) - slayP(t, n * pW(S0, x.partD(t, 'rider')))) * value(t, side)));
  add('Heroic Strength', base.p * up);
  add('Heroic Defence', (1 - base.p) * strikesWorth(theirs, [m], side, ch, ourTrap, foeSup) * .75);
  // all enemies slain: he moves on and fights once more
  const tough = theirs.reduce((s, t) => s + t.w + (t.F > 0 ? .8 : 0), 0), lam = ours.reduce((s, o) => s + attacksOf(o, ch(o), theirs) * Math.max(...theirs.map(t => pW(strengthOf(o), x.partD(t, 'rider')) * (trap.has(t.id) ? 2 : 1))), 0);
  const all = base.p * slayP({ w: Math.round(tough), F: 0 }, lam);
  if (all > .25) { let next = 0; for (const e of x.foesOf(side)) if (!theirs.includes(e) && !e.engine && e.on == null && x.edge(m, e) <= x.S(m).mv) next = Math.max(next, combatWorth(side, [m], [e], { charged: () => true, foeSup: spearsFor([e], foe, true) }).v); add('Heroic Combat', all * next); }
  return best && Object.assign(best, { f });
}
/* what moving first is worth without Priority: the Charges that he and the friends within 6" can make now, and the ones they would suffer */
function moveFirstWorth(m, side) {
  const x = E(), g = x.alive(side).filter(o => (o === m || x.edge(o, m) <= 6) && !x.engaged(o) && !o.prone && !o.engine), en = x.foesOf(side); let v = 0;
  for (const o of g) {
    const bud = x.moveBudget(o), can = en.filter(e => !e.engine && e.on == null && x.edge(o, e) <= bud); let top = 0;
    for (const e of can) top = Math.max(top, combatWorth(side, [o], [e], { charged: q => q === o, sup: spearsFor([o], side), foeSup: spearsFor([e], x.other(side)) }).v - combatWorth(side, [o], [e], { charged: q => q === e, foeSup: spearsFor([e], x.other(side)) }).v);
    v += Math.min(2.5, top) * .3;
  }
  return v;
}

/* ---------- decisions ---------- */
const AI = { dbg: { bestCharge: (m, s) => bestCharge(m, s), bestMove: (m, s) => bestMove(m, s), posValue: (m, x, z, s) => posValue(m, x, z, s, 0), objValue: (m, x, z, s) => objValue(m, x, z, s) },
  get brain() { return brain; },
  GENES, LEVELS,
  setLevel(l) { if (LEVELS[levelKey(l)]) { brain.level = levelKey(l); save(); } },
  levelName: l => { const L = LEVELS[levelKey(l)]; return `${L.name} (${L.tag})`; },
  reset() { brain = fresh(); save(); },
  take(s) { if (s && s.w) { brain = upgrade(s); window.dispatchEvent(new Event('npc-brain')); } },   // what the account holds (js/account.js)
  movePhase, shootPhase, combatOptions, duelMight,
  /* with Priority the NPC picks the order of the Combats: first where the enemy has nowhere to go now, last where its own men have nowhere to go, because every
     Combat that is over makes room */
  nextFight(open, side) {
    if (!skill('order')) return null;
    const x = E(), G = x.G, foe = x.other(side), live = (f, s) => f[s].map(i => G.models[i]).filter(m => m.alive); let best = null;
    for (const f of open) {
      const ours = live(f, side), theirs = live(f, foe); if (!ours.length || !theirs.length) return null;
      const trap = new Set(theirs.filter(t => x.wouldBeTrapped(t, f)).map(t => t.id)), ourTrap = new Set(ours.filter(t => x.wouldBeTrapped(t, f)).map(t => t.id)), ch = m => !!m.st.charged;
      const o = { sup: f.sup[side].length, foeSup: f.sup[foe].length, charged: ch }, w = (t, u) => combatWorth(side, ours, theirs, Object.assign({}, o, { trap: t, ourTrap: u })).v, none = new Set();
      const v = w(trap, none) - w(none, none) + (w(none, ourTrap) - w(none, none));
      if (!best || v > best.v + 1e-9) best = { f, v };
    }
    return best && best.f;
  },
  /* a Warband's arrival roll: the best result a free change gives; Might only when it brings on a Warband that has waited too long */
  arriveValue(side, wb, o) {
    const x = E(), cap = x.waitMen(side, wb).find(m => m.captain), M = cap ? x.might(cap) : 0;
    return o.free < o.need && o.top >= o.need && o.need - o.free === 1 && M >= 2 && (!o.mael || x.G.turn >= 3) ? o.need : o.free;
  },
  /* the point where a Warband enters: near the centre (Reconnoitre: in a lane with few enemies) for our own, the worst of those for one of theirs */
  arriveAt(who, side, wb, pts) {
    const x = E(), G = x.G, foes = x.alive(x.other(side)), pals = x.alive(side), sg = x.edgeSg(side);
    // Command the Battlefield: where we have few men yet, and no more of them than it can take on
    const val = p => G.scen === 'command_battlefield' ? -pals.reduce((t, q) => t + Math.max(0, 1 - Math.hypot(q.x - p.x, q.z - p.z) / 20), 0) * .12 - Math.max(0, foes.filter(e => Math.hypot(e.x - p.x, e.z - p.z) < 14).length - p.plan.length) * .3 - Math.max(0, 8 - Math.max(Math.abs(p.x) < 23 ? Math.abs(p.x) : 0, Math.abs(p.z) < 23 ? Math.abs(p.z) : 0)) * .1
      : G.scen === 'reconnoitre'
      ? -foes.reduce((t, e) => t + (e.z * sg < p.z * sg ? Math.max(0, 1 - Math.abs(e.x - p.x) / 10) : 0), 0) - pals.reduce((t, q) => t + Math.max(0, 1 - Math.hypot(q.x - p.x, q.z - p.z) / 10), 0) * .15 - Math.abs(p.x) * .01
      : -Math.hypot(p.x, p.z) * .25 - Math.max(0, foes.filter(e => Math.hypot(e.x - p.x, e.z - p.z) < 14).length - p.plan.length) * .3 + Math.min(6, pals.filter(q => Math.hypot(q.x - p.x, q.z - p.z) < 14).length) * .1;
    return pts.map(p => ({ p, v: (who === side ? 1 : -1) * val(p) })).sort((a, b) => b.v - a.v)[0].p;
  },
  async hcMove(ids) {
    const x = E();
    for (const id of ids) {
      const m = x.G.models[id]; if (!m.alive || !x.G.hcMove || x.artsOf(m).some(x.artMoved)) continue;   // an Artefact that has moved this turn would stay behind
      let best = null;
      // an enemy whose fight is already over this turn is no use: it would not be fought again
      const over = new Set(x.G.fights.filter(f => f.done).flatMap(f => f.good.concat(f.evil)));
      for (const e of x.foesOf(m.side)) { if (over.has(e.id) || x.edge(m, e) > x.moveBudget(m)) continue; if (!x.canSee(m, e)) continue; const s = x.chargeSpot(m, e); if (!s) continue; const v = chargeValue(m, e, m.side); if (!best || v > best.v) best = { e, v }; }
      m.st.rode = 0; if (best && best.v > 0) await x.hcMoveTo(m, 0, 0, best.e);
      if (m.alive && m.st.rode && x.G.hcMove && x.G.hcMove.ids.includes(id)) ids.push(id);   // Majestic Steed: he rides on
    }
  },
  /* Sam's Frying Pan: worth it against a strong enemy his Strikes would hardly harm */
  fryingPan(w, pool, struck) {
    const x = E(), t = pool.slice().sort((a, b) => value(b, w.side) - value(a, w.side))[0];
    const hurt = Math.max(0, ...struck.filter(o => o.alive).map(o => Math.min(1, attacksOf(w, false, [o]) * pW(strengthOf(w), x.partD(o, 'rider')) / Math.max(1, o.w)) * value(o, w.side)));
    return .5 * .4 * value(t, w.side) > hurt ? t : null;
  },
  /* Bifur's Embedded Axe: only while the axe is still stuck, and only when a headbutt wounds about as well as his Strikes would */
  headbutt(w, struck, trapped, D) {
    const x = E(); if (w.axeFree) return null;
    const two = D.use2h[w.id] ? 1 : 0, str = strengthOf(w), hit = (t, s, n) => 1 - Math.pow(1 - pW(s, x.partD(t, 'rider')), n);
    const t = struck.filter(o => o.alive).sort((a, b) => hit(b, 4, 1) - hit(a, 4, 1))[0]; if (!t) return null;
    const own = Math.max(...struck.filter(o => o.alive).map(o => hit(o, str + two, x.S(w).a * (trapped.has(o.id) ? 2 : 1))));
    return hit(t, 4, 1) >= own * .6 && t.w <= 1 ? t : null;
  },
  /* Mattock: give up a model's Strikes to knock an enemy down when the friends who strike after it gain more from it than its own Strikes are worth.
     hammers: who may do it; foes: who may be struck; strikers: everyone who still strikes, the hammers included */
  mattock(hammers, foes, strikers, trapped) {
    const x = E(), exp = (m, t) => attacksOf(m, false, [t]) * pW(strengthOf(m), x.partD(t, 'rider')), slay = (t, lam) => { let p = 0, q = Math.exp(-lam); for (let i = 0; i < Math.max(1, t.w + (t.F || 0) * .5); i++) { p += q; q *= lam / (i + 1); } return 1 - p; };
    let best = null;
    for (const w of hammers) for (const t of foes) {
      if (trapped.has(t.id)) continue;
      const d = x.S(w).s - x.S(t).s; let ok = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + d >= b) ok++;
      const p = ok / 36, rest = strikers.filter(o => o !== w).reduce((s, o) => s + exp(o, t), 0);
      const gain = p * slay(t, rest * 2) + (1 - p) * slay(t, rest) - slay(t, rest + exp(w, t));
      if (gain > .03 && (!best || gain * value(t, w.side) > best.v)) best = { w, t, v: gain * value(t, w.side) };
    }
    return best;
  },
  worth: (m, side) => value(m, side),
  /* the Ring of Durin (once per game) and Longbeard (a Will point): only when the armies are close, and the ring only on a fair chance */
  rerollPriority(side, chance, balin, ring) {
    const x = E(), close = x.alive(side).some(m => x.foesOf(side).some(e => x.edge(m, e) <= 8));
    if (!close || chance < 1 / 3) return 'n';
    return balin && x.will(balin) > 0 ? 'balin' : ring && chance >= .5 ? 'ring' : 'n';
  },
  /* Strikes after a won Duel: each striker in turn picks the target where its Strikes add the most to the
     chance of slaying something worth having, counting what the strikers before it will already do. */
  strikeAim(list, trapped, side) {
    const x = E(), dealt = {}, out = {};
    const exp = (m, t) => { const n = trapped.has(t.id) ? 2 : 1; return attacksOf(m, false, [t]) * n * pW(strengthOf(m), x.partD(t, 'rider')); };
    // chance to slay: at least t.w Wounds from Poisson-spread Strikes; Fate saves some
    const killP = (t, lam) => { lam *= (t.F || 0) > 0 ? .6 : 1; let p = 0, term = Math.exp(-lam); for (let i = 0; i < Math.max(1, t.w); i++) { p += term; term *= lam / (i + 1); } return 1 - p; };
    const order = list.slice().sort((a, b) => Math.max(...b.tg.map(t => exp(b.m, t))) - Math.max(...a.tg.map(t => exp(a.m, t))));
    for (const { m, tg } of order) {
      let best = null;
      for (const t of tg) {
        const before = dealt[t.id] || 0, add = exp(m, t);
        const v = (killP(t, before + add) - killP(t, before)) * value(t, side);
        if (!best || v > best.v) best = { t, v, add };
      }
      if (!best) continue;
      out[m.id] = best.t.id; dealt[best.t.id] = (dealt[best.t.id] || 0) + best.add;
    }
    return out;
  },
  /* War Beasts and Siege Engines */
  driveChariot,
  trampleTo: b => steerBeast(b, b.side),
  stampedeDir(b) {
    const x = E(); let best = null;
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, p = x.tramplePath(b, a, x.S(b).mv);
      let v = 0; for (const h of p.met) { const o = x.G.models[h.id]; v += (o.side === b.side ? 1 : -1) * value(o, x.other(b.side)); }
      if (p.why === 'edge' && !p.met.length) v += 40;
      if (p.why && p.why !== 'edge' && !p.met.length) v += 8;
      if (!best || v > best.v) best = { a, v };
    }
    return best.a;
  },
  aimHowdah(m, b) { const x = E(), W = MISSILES[m.gear.missile] || { s: 10 }, s = m.engine ? x.U(m).engine.s : W.s; return pW(s, b.howdah.d) * 9 / b.howdah.w > pW(s, x.S(b).d) * 6 / b.w * 1.3 ? 'howdah' : 'rider'; },
  detonate(c) { return blastValue(c, c.side) > .5; },
  siegeScatter(side, list, may) { if (may) { const t = list.filter(o => o.side !== side).sort((a, b) => value(b, side) - value(a, side))[0]; return t || null; } return list.slice().sort((a, b) => value(a, E().other(side)) - value(b, E().other(side)))[0]; },
  siegeHeads(e, t) { const x = E(); return x.alive(t.side).filter(o => x.edge(o, t) <= 3 && !x.courageAuto(o, 'heads')).length >= 3; },
  bpa(w, rendable, opts, hurlable, sups, mawable = [], webable = []) {
    const x = E(), sw = x.S(w).s, a = x.S(w).a + (x.flag(w, 'monstrousCharge') && w.st.charged ? 1 : 0);
    const live = rendable.filter(l => l.alive); if (!live.length) return null;
    const soft = live.slice().sort((p, q) => x.partD(p, 'rider') - x.partD(q, 'rider'))[0];
    const strikes = a * pW(sw, x.partD(soft, 'rider')) * (soft.prone || (x.flag(w, 'monstrousCharge') && w.st.charged && x.S(soft).s < sw) ? 2 : 1);
    const rt = live.slice().sort((p, q) => (value(q, w.side) * pW(sw, x.S(q).s)) - (value(p, w.side) * pW(sw, x.S(p).s)))[0];
    const rend = a * pW(sw, x.S(rt).s) * (x.isHero(rt) ? 1.25 : 1);
    let best = { k: null, v: strikes };
    if (x.flag(w, 'bagEnemy')) { const k = AI.trollMeal(w, webable.filter(l => l.alive && !x.isCav(l) && !l.engine && x.U(l).base === 25 && !l.bagged), x.flag(w, 'mince') ? live : [], live, new Set()); if (k && k.v > k.strikes * 1.4) return null; }   // the bag or the pot is better: trollMeal asks again after the enemy has Backed Away
    if (rend > best.v * 1.15) best = { k: 'rend', t: rt, v: rend };
    if (opts.includes('crush')) { // Crushing Strength: S10 hits until one fails, on average p/(1-p) Wounds
      const cw = t => { const p = pW(10, x.partD(t, 'rider')); return Math.min(p / Math.max(.05, 1 - p), t.w + t.F * .5) * (x.isHero(t) ? 1.25 : 1); };
      const ct = live.slice().sort((p, q) => cw(q) * value(q, w.side) - cw(p) * value(p, w.side))[0];
      if (ct && cw(ct) > best.v * 1.05) best = { k: 'crush', t: ct, v: cw(ct) };
    }
    if (opts.includes('hurl')) {
      const ht = hurlable.filter(l => l.alive).sort((p, q) => value(q, w.side) * pW(6, x.partD(q, 'rider')) - value(p, w.side) * pW(6, x.partD(p, 'rider')))[0];
      if (ht) { const v = 2 * pW(6, x.partD(ht, 'rider')) + .85 + (x.isCav(ht) ? .4 : 0) + (x.isHero(ht) ? .3 : 0); if (v > best.v * 1.1) best = { k: 'hurl', t: ht, v }; }
    }
    if (opts.includes('maw')) {
      const mt = mawable.filter(l => l.alive).sort((p, q) => value(q, w.side) - value(p, w.side))[0];
      if (mt) { const v = 5 / 6 * (x.isHero(mt) && x.might(mt) + (mt.fate || 0) > 0 ? .6 : 1) * Math.min(3, mt.w) * (x.isHero(mt) ? 1.4 : 1) + (w.w < w.wMax ? .3 : 0); if (v > best.v * 1.05) best = { k: 'maw', t: mt, v }; }
    }
    if (opts.includes('momentum')) {
      const foes = x.alive(x.other(w.side)).filter(o => x.touching(o, w));
      const v = foes.reduce((s, o) => s + pW(9, x.partD(o, 'rider')) + (x.isCav(o) ? pW(9, x.partD(o, 'mount')) * .5 : 0), 0);
      if (v > best.v * 1.05) best = { k: 'momentum', v };
    }
    if (opts.includes('web')) {   // Caught in a Web: an S8 hit, and a survivor is Paralysed
      const wt = webable.filter(l => l.alive).sort((p, q) => value(q, w.side) - value(p, w.side))[0];
      if (wt) { const p = pW(8, x.partD(wt, 'rider')), v = (p * Math.min(1, 1 / wt.w) + (1 - p * Math.min(1, 1 / wt.w)) * .7) * (x.isHero(wt) ? 1.4 : 1); if (v > best.v * 1.05) best = { k: 'web', t: wt, v }; }
    }
    if (opts.includes('squash')) {   // Squash 'em to Jelly (Tom): an S6 hit on everybody he touches, and they fall over
      const v = webable.filter(l => l.alive && x.touching(l, w)).reduce((s, o) => s + pW(6, x.partD(o, 'rider')) / Math.max(1, o.w) + .12, 0); if (v > best.v * 1.05) best = { k: 'squash', v };
    }
    if (opts.includes('roast')) {   // Roast 'em Slowly (Bert): a Strength 5 hit in this End Phase and maybe the next, and he is out of the line
      const rt2 = webable.filter(l => l.alive && !l.ablaze && !l.engine && !x.flag(l, 'immovable') && !x.flag(l, 'fireImmune')).sort((p, q) => value(q, w.side) - value(p, w.side))[0];
      if (rt2) { const v = (1.3 * pW(5, x.partD(rt2, 'rider')) + .25) * (x.isHero(rt2) ? 1.3 : 1); if (v > best.v * 1.1) best = { k: 'roast', t: rt2, v }; }
    }
    if (opts.includes('barge')) { const n = live.length + sups.length; const v = .12 * n + (strikes < .3 ? .35 : 0); if (v > best.v * 1.2) best = { k: 'barge', v }; }
    return best.k ? best : null;
  },
  /* a Troll who won: his Strikes, the bag (out of the battle unless he is roused: harder when nobody stands by him) or Bill's mincing (the two totals against each other) */
  trollMeal(w, bag, mince, pot, trapped) {
    const x = E(), side = w.side, str = x.S(w).s, a = x.S(w).a;
    const kill = (o, n) => { const p = pW(str, x.partD(o, x.isCav(o) ? x.easier(str, o) : 'rider')), h = 1 - Math.pow(1 - p, n); return value(o, side) * (o.w + (o.F || 0) * .5 <= 1 ? h : Math.min(1, n * p / (o.w + (o.F || 0) * .5))); };
    const on = pot.filter(o => o.alive).sort((p, q) => kill(q, trapped.has(q.id) ? 2 : 1) - kill(p, trapped.has(p.id) ? 2 : 1)); let strikes = 0;
    for (let i = 0; i < Math.min(a, on.length); i++) { const n = i === 0 ? a - Math.min(a, on.length) + 1 : 1; strikes += kill(on[i], n * (trapped.has(on[i].id) ? 2 : 1)); }
    let best = null;
    for (const t of bag) { const pals = x.alive(t.side).filter(o => o !== t && !o.paralysed && x.edge(o, t) <= 2).length, v = value(t, side) * (pals > 2 ? .45 : pals ? .55 : .7); if (!best || v > best.v) best = { k: 'bag', t, v }; }
    for (const t of mince) { let p = 0; for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) p += Math.min(1, Math.abs(i + str - j - x.S(t).s) / (t.w + (t.F || 0) * .5)) / 36; const v = value(t, side) * p; if (!best || v > best.v) best = { k: 'mince', t, v }; }
    return best && best.v > strikes * 1.05 ? Object.assign(best, { strikes }) : null;
  },
  /* Lingering Cold (Tom): worth a Will Point when it takes the higher Fight Value away from his enemies, or from a Hero he has to beat */
  lingeringCold(t, pool, f) {
    const x = E(), top = ids => Math.max(0, ...ids.map(i => x.G.models[i]).filter(m => m.alive).map(m => x.S(m).f)), mine = top(f[t.side]), foes = f[x.other(t.side)], o = pool.slice().sort((a, b) => x.S(b).f - x.S(a).f)[0];
    const rest = top(foes.filter(i => i !== o.id)), was = Math.max(rest, x.S(o).f), now = Math.max(rest, Math.ceil(x.S(o).f / 2));
    return was >= mine && now < was && (now < mine || was > mine) ? o : null;
  },
  /* Howl of the Wolf Pack: in the turn in which most of the pack is in combat, or when the General may not live to howl later */
  wolfHowl(side, gen) {
    const x = E(), ms = x.alive(side).filter(m => !x.hiddenM(m)), n = ms.filter(m => x.engaged(m)).length, last = x.G.maxTurns && x.G.turn >= x.G.maxTurns - 1;
    return n >= Math.max(3, ms.length * .5) || (x.engaged(gen) && gen.w <= 1 && n >= 2) || (last && n >= 2);
  },
  /* the Dark Lord Sauron: his Strikes, one hit on everybody, or the Flames on one enemy */
  darkLord(w, one, foes, friends, trapped) {
    const x = E(), side = w.side, str = x.S(w).s, kill = (o, s, n) => { const p = pW(s, x.partD(o, x.isCav(o) ? x.easier(s, o) : 'rider')), h = 1 - Math.pow(1 - p, n); return value(o, side) * (o.w <= 1 ? h : Math.min(1, n * p / o.w)); };
    const left = one.slice().sort((a, b) => kill(b, str, 2) - kill(a, str, 2)); let strikes = 0;
    if (left.length) for (let i = 0, per = Math.max(1, Math.floor(x.S(w).a / left.length)); i < Math.min(left.length, x.S(w).a); i++) strikes += kill(left[i], str, (i === 0 ? x.S(w).a - per * (Math.min(left.length, x.S(w).a) - 1) : per) * (trapped.has(left[i].id) ? 2 : 1));
    const all = foes.reduce((s, o) => s + kill(o, 8, 1), 0) - friends.reduce((s, o) => s + pW(8, x.partD(o, 'rider')) * value(o, x.other(side)) * 1.2, 0);
    let best = { k: null, v: strikes * 1.05 };
    if (all > best.v) best = { k: 'unstop', v: all };
    for (const t of one) { const v = kill(t, 10, 1) + (t.w > 1 || x.partD(t, 'rider') >= 9 ? value(t, side) * .2 : 0); if (v > best.v) best = { k: 'flames', t, v }; }
    return best.k ? best : null;
  },
  hurlTarget(w, h, cands, mine) {
    const x = E(), score = e => (x.S(e).s <= 5 ? .5 : 0) + pW(6, x.partD(e, 'rider')) * (x.isHero(e) ? 2 : 1) * (e.w <= 1 ? 1.5 : 1) + (x.isCav(e) ? .6 : 0);
    return cands.slice().sort((p, q) => mine ? score(q) - score(p) : score(p) - score(q))[0];
  },
  rend(w, losers) { const x = E(); const t = losers.filter(l => l.alive).sort((a, b) => x.S(a).s - x.S(b).s)[0]; if (!t) return false; return pW(x.S(w).s, x.S(t).s) > pW(x.S(w).s, x.partD(t, 'rider')) * 1.6; },
  /* add.tgt: whom a To Wound roll is against */
  might(m, roll, need, label, add) {
    if (skill('rash') && Math.random() < .5) return false;
    const x = E(), gap = need - roll, left = x.might(m) - gap, reserve = Math.round(W(m.side, 'mightKeep'));
    if (skill('might')) {
      const t = add && add.tgt != null ? x.G.models[add.tgt] : null, cost = gap * .9 * W(m.side, 'mightKeep') + (left < 1 ? .4 : 0);
      if (/Wound/.test(label) && t && t.side !== m.side) return value(t, m.side) * (t.w <= 1 ? 1 : .45) * (t.F > 0 ? .5 : 1) > cost;
      if (/Fate/.test(label)) return value(m, m.side) * (m.w <= 1 ? 1 : .35) > cost * .8;
    }
    if (/Fate|Courage/.test(label)) return true;
    if (/Wound/.test(label)) return gap <= 1 && left >= reserve * .5;
    if (/Casting|Resist/.test(label)) return gap <= 1 && left >= 0;
    if (/Jump/.test(label)) return gap <= 1 && left >= reserve;
    return gap <= 1 && left >= reserve;
  },
  resist(t, caster, key, best, free) {
    const x = E(), harm = { transfix: 2, compel: 1.5, flameburst: 2, blast: 1.8, curse: 1, staffbroken: 2.6, foil: .6, blackdart: 1.8, wither: 1.5, panic: 1.8, banish: 2, chill: 2.2 }[key] || 1, w = x.castWill(t) + (t.mount && t.mount.W || 0);
    if (best >= 6) return harm >= 2 && w >= 2 ? 1 : 0;
    if (harm >= 2) return Math.min(w, best >= 5 ? 2 : 1);
    return w >= 3 ? 1 : 0;
  },
  /* ----- Minas Morgul and The Black Gate ----- */
  // Morgul Blade: worth drawing on a Hero or a many-Wound model it can hurt
  morgulBlade(w, tg, trapped) {
    const x = E(), side = w.side;
    let best = null;
    for (const t of tg) {
      const part = x.isCav(t) ? x.easier(x.U(w).stats[3], t) : 'rider', p = pW(x.isCav(w) ? x.U(w).stats[3] : x.S(w).s, x.partD(t, part));
      const worth = (t.w >= 2 || x.isHero(t) ? value(t, side) : 0) * p * (trapped.has(t.id) ? 1.6 : 1);
      if (worth > 1.2 && (!best || worth > best.v)) best = { t, v: worth };
    }
    return best ? best.t : null;
  },
  crownFire(m) { const x = E(); return x.G.fights.some(f => f[m.side].includes(m.id) && f[x.other(m.side)].length >= 1); },
  // Temptation of Sauron: the enemy most likely to fail whose move helps us most
  temptTarget(side, pool) {
    const x = E(), fr = x.alive(side);
    let best = null;
    for (const t of pool) {
      const pFail = Math.max(0, Math.min(1, P2D6Fail(x.S(t).i)));
      const near = fr.some(f => x.edge(f, t) <= x.S(t).mv + 1), v = pFail * value(t, side) * (near ? 1 : .5) * (x.isHero(t) ? 1.3 : 1);
      if (!best || v > best.v) best = { t, v };
    }
    return best && best.v > .4 ? best.t : null;
  },
  temptMove(t, charges) {
    const x = E(), side = x.other(t.side);
    // drag it into a fight it is likely to lose: our best fighter, ideally where friends can join
    let best = null;
    for (const c of charges) {
      if (x.isCav(t) || x.isMonster(t)) break;   // never hand the enemy a Cavalry or Monster charge
      const help = x.alive(side).filter(o => o !== c.e && x.edge(o, c.e) <= 4).length;
      const v = (x.S(c.e).f - x.S(t).f) * .4 + help * .5 + x.S(c.e).a * .2;
      if (!best || v > best.v) best = { charge: c.e, v };
    }
    if (best && best.v > .8) return best;
    // else lead it away from the fight, back towards its own edge
    const L = Math.hypot(t.x, t.z) || 1, mv = x.S(t).mv, foeEdge = x.edgeSg ? x.edgeSg(t.side) : (t.side === 'good' ? 1 : -1);
    for (const k of [1, .75, .5, .25]) {
      const px = t.x, pz = t.z + foeEdge * mv * k;
      if (Math.abs(pz) > x.HALF - t.r || x.blockedAt(px, pz, t)) continue;
      const q = x.findPath(t, px, pz, 'move'); if (!q.err && q.cost <= mv + 1e-6) return { x: px, z: pz };
    }
    return null;
  },
  fellLight(m, pool) {
    const x = E(), side = m.side;
    let best = null;
    for (const t of pool) {
      const pFail = P2D6Fail(x.S(t).i), v = pFail * (value(t, side) * (x.isHero(t) ? 1.2 : 1) + (x.isCav(t) ? 1 : 0));
      if (!best || v > best.v) best = { t, v };
    }
    return best && best.v > .3 && P2D6Fail(x.S(best.t).i) > .12 ? best.t : null;
  },
  shadowPawn(k, wraiths) {
    const x = E(), w = wraiths.slice().sort((a, b) => ((x.U(b).mwf || [0, 0])[1] - b.W) - ((x.U(a).mwf || [0, 0])[1] - a.W))[0];
    return w && w.W <= 2 && (x.U(w).mwf || [0, 0])[1] - w.W >= 3 ? w : null;
  },
  /* the named Ringwraiths' Will abilities (Army of the Great Eye): only with Will to spare (3 or more) */
  wraithWill(m, k) {
    const x = E(); if (x.will(m) < 3) return null;
    const foes = x.foesOf(m.side), near = (o, r) => x.edge(o, m) <= r;
    if (k === 'mimicry') {
      const st = x.S(m), gain = o => { const t = x.S(o); return Math.max(0, t.f - st.f) * .6 + Math.max(0, t.a - st.a) * 1.2 + Math.max(0, t.s - st.s) * .5; };
      const o = foes.filter(o => x.touching(o, m)).sort((a, b) => gain(b) - gain(a))[0];
      return o && gain(o) >= 1 ? String(o.id) : null;
    }
    if (k === 'essenceLeech') return x.S(m).a <= 2 ? 'a' : 'f';
    if (k === 'pall') return foes.filter(o => o.gear.missile && !x.engaged(o)).length >= 3 ? 'y' : null;
    if (k === 'sapFort') return foes.some(o => x.isHero(o) && x.might(o) > 0 && near(o, 12)) ? 'y' : null;
    if (k === 'miasma') return foes.filter(o => !x.isHero(o) && near(o, 12)).length >= x.alive(m.side).filter(o => !x.isHero(o) && near(o, 12)).length + 2 ? 'y' : null;
    if (k === 'arcanaLeech') return x.alive(m.side).filter(o => o !== m && x.U(o).powers && near(o, 6)).length >= 1 ? 'y' : null;
    if (k === 'poisonMaster') return x.alive(m.side).filter(o => x.flag(o, 'poisoned') && near(o, 6)).length >= 3 ? 'y' : null;
    if (k === 'ruleFear') return x.alive(m.side).filter(o => !x.isHero(o) && near(o, 6) && x.engaged(o)).length >= 3 ? 'y' : null;
    return null;
  },
  /* Master of Battle after a failed roll: pay for the same Heroic Action only when it is a Heroic Move or Combat and Might is plentiful */
  masterOfBattle(g, h, phase) { const x = E(); return x.might(g) >= 2 && (h === 'Heroic Move' || (h === 'Heroic Combat' && phase === 'fight')); },
  orcTime(g, orcs) { return orcs.length >= 3; },
  /* Dunlending War Cry: a big clash, or late in the battle with anyone fighting */
  warCry(t, men) { return men.length >= 4 || E().G.turn >= 8; },
  /* Lethal Toxins: a big clash, or late in the battle with anyone fighting */
  lethalToxins(t, men) { return men.length >= 4 || E().G.turn >= 8; },
  /* Seize Command: only for a wounded General without Fate whom an enemy can reach next turn, when a healthier Hero out of that reach can take over and the
     loss does not Break the army or bring it down to a quarter */
  seizeCommand(gen, heirs) {
    const x = E(), side = gen.side, sd = x.G.sides[side], foes = x.foesOf(side), reach = m => foes.some(o => x.edge(o, m) <= x.S(o).mv + 1);
    if (!gen.lost || gen.F > 0 || !reach(gen) || (!sd.broken && x.casualties(side) + 1 > sd.start * .5) || x.standing(side) - 1 <= sd.start * .25) return null;
    const best = heirs.filter(o => o.w > 1 && !o.lost && !(o.alive && reach(o))).sort((a, b) => b.w + (b.F || 0) - a.w - (a.F || 0))[0];
    return best ? best.id : null;
  },
  /* She is always hungry: a cheap friend is eaten only when an enemy is within her reach this turn, and never when that Breaks her own army */
  shelobFeed(m, food) {
    const x = E(), sd = x.G.sides[m.side]; if (!x.foesOf(m.side).some(e => x.edge(e, m) <= x.S(m).mv)) return null;
    if (!sd.broken && x.casualties(m.side) + 1 > sd.start * .5) return null;
    return food.filter(o => !x.isHero(o)).sort((a, b) => value(a, m.side) - value(b, m.side))[0] || null;
  },
  /* Swift Hunter: only when the enemy would move first */
  swiftHunter(m, food) {
    const x = E();
    return x.G.priority === m.side ? null : this.shelobFeed(m, food);
  },
  heartDark(k, orcs) {
    const x = E(); if (k.W > 1) return null;
    return orcs.filter(o => !x.engaged(o)).sort((a, b) => x.edge(k, b) - x.edge(k, a))[0] || null;
  },
  compelTarget(t, full) {
    const x = E(), side = x.other(t.side), fr = x.alive(side), half = full ? x.S(t).mv : Math.ceil(x.S(t).mv / 2), strong = full || value(t, side) > 5;
    let best = null;
    for (let k = 0; k < 24; k++) {
      const rr = half * (k < 12 ? 1 : .6), a = k / 12 * Math.PI * 2, cx = t.x + Math.sin(a) * rr, cz = t.z + Math.cos(a) * rr;
      if (full && fr.some(o => Math.hypot(o.x - cx, o.z - cz) - o.r - t.r <= 1.05)) continue;
      const p = x.findPath(t, cx, cz, full ? 'move' : 'charge'); if (p.err || p.cost > half + 1e-6) continue;
      const d = Math.min(...fr.map(o => Math.hypot(o.x - cx, o.z - cz)));
      const v = strong ? d : -d;
      if (!best || v > best.v) best = { x: cx, z: cz, v };
    }
    return best;
  },
  lightningPoint,
  heroics(phase, side, list) {
    const x = E(), G = x.G, dec = {}, wise = !!skill('might'), taken = new Set(); let first = null;
    for (const { m, opts: may } of list) {
      const opts = phase === 'move' && x.stoicStand(m) ? may.filter(h => h !== 'Heroic Move' && h !== 'Heroic March') : may;   // Stoic Defence: nobody Moves, so neither is any use
      // a war drum is free: beat it when more of its friends would march than could charge now (those charge before the drummer Activates)
      if (opts.includes('War Drum')) {
        const kin = x.alive(side).filter(o => x.marchesToDrum(m, o)), foes = x.foesOf(side), ready = kin.filter(o => foes.some(e => x.edge(o, e) <= x.S(o).mv)).length;
        if (kin.length > ready * 2) { dec[m.id] = 'War Drum'; continue; }
      }
      let pick = null;
      // Monstrous Rampage: the free Heroic Combat of a Mûmak's rider, when the Mûmak is likely to slay everyone it fights
      if (phase === 'fight' && m.on != null) {
        const b = G.models[m.on], f = G.fights.find(f => f[side].includes(m.on));
        if (f && opts.includes('Heroic Combat') && x.heroicCost(m, 'Heroic Combat') === 0 && f[x.other(side)].reduce((s, i) => s + G.models[i].w, 0) <= x.S(b).a) dec[m.id] = 'Heroic Combat';
        continue;
      }
      const score = (h, v) => { if (opts.includes(h) && (!pick || v > pick.v)) pick = { h, v }; };
      // Wulf's Revenge: the free Challenge of the enemy General, once he is strong enough for him
      if (phase === 'fight' && opts.includes('Heroic Challenge')) { const r = x.revengeFoe(m); if (r && x.S(m).f + m.w >= x.S(r).f + r.w - 1) { dec[m.id] = 'Heroic Challenge'; continue; } }
      if (wise && phase === 'fight') {
        const f = G.fights.find(f => f[side].includes(m.id)), ct = x.challengeTargets(m), free = h => x.heroicCost(m, h) === 0;
        const b = f && fightHeroic(m, side, opts, f, taken);
        if (ct.length && opts.includes('Heroic Challenge') && x.might(m) >= 2 && ct.some(t => x.S(m).f + m.w > x.S(t).f + t.w) && !(b && b.v > 1.5)) { dec[m.id] = 'Heroic Challenge'; continue; }
        if (b && b.v > (free(b.h) ? .1 : mightPrice(m))) { dec[m.id] = b.h; if (b.h === 'Heroic Strike') taken.add(f); }
        continue;
      }
      const en = x.foesOf(side), dN = en.length ? Math.min(...en.map(e => x.edge(m, e))) : 99;
      if (phase === 'move') {
        if (G.sides[side].broken) score('Heroic Resolve', 2);
        // Might wins fights: march only while the enemy is still two moves away and a Might point is left for the fighting
        // March to the Lonely Mountain (Thorin's Company): paid with Will, by one Dwarf for everybody around him
        const byWill = opts.includes('Heroic March') && x.marchWill(m, 'Heroic March');
        if (dN > x.S(m).mv * 2 + 2 && byWill) { if (x.will(m) >= 2 && !m.fx.hmarch && !Object.entries(dec).some(([i, h]) => h === 'Heroic March' && x.edge(G.models[i], m) <= 5)) dec[m.id] = 'Heroic March'; continue; }
        // "The Dwarves, they're rallying" (Erebor Reclaimed): one Hero marches for everybody around him, also to Charge from further away
        if (x.rallies(m) && opts.includes('Heroic March')) {
          const near = x.alive(side).filter(o => o === m || x.edge(o, m) <= 6), marching = near.some(o => dec[o.id] === 'Heroic March');
          const reach = near.filter(o => x.rallies(o) && !x.engaged(o) && (d => d > x.S(o).mv && d <= x.S(o).mv + 3)(Math.min(99, ...en.map(e => x.edge(o, e))))).length;
          if (!marching && x.might(m) >= 2 && (reach >= 2 || (near.length >= 4 && dN > x.S(m).mv * 2 + 2))) score('Heroic March', reach >= 2 ? 1.25 : 1.1);
        } else if (!m.gear.drum && dN > x.S(m).mv * 2 + 2 && (x.might(m) >= 2 || x.heroicCost(m, 'Heroic March') === 0)) score('Heroic March', 1.1);   // a Drummer beats his drum instead: it reaches further
        if (G.priority !== side && dN <= x.moveBudget(m) + 1) { if (m.st.freeMove && opts.includes('Heroic Move')) { dec[m.id] = 'Heroic Move'; continue; }
          if (!wise) score('Heroic Move', 1.3);
          else if (opts.includes('Heroic Move')) { const v = moveFirstWorth(m, side) - mightPrice(m); if (v > 0 && (!first || v > first.v)) first = { m, v }; } }
        if (x.U(m).powers && x.will(m) >= 1 && dN <= 14) score('Heroic Channelling', .9 * W(side, 'magic'));
      } else if (phase === 'shoot') {
        const shooters = x.alive(side).filter(o => o.gear.missile && x.edge(o, m) <= 6).length;
        // Loose! pays when enemy shooters would otherwise shoot first
        const could = x.looseList(m).length + (x.shootBar(m) ? 0 : 1), threat = x.foesOf(side).filter(e => !x.shootBar(e) && x.alive(side).some(o => x.edge(e, o) <= MISSILES[e.gear.missile].r)).length;
        if (G.priority !== side && could >= 3 && threat >= 3) score('Heroic Shoot', .7 + Math.min(could, threat) * .06);
        if (shooters >= 2) score('Heroic Accuracy', .5 + shooters * .1);
      } else {
        const ct = x.challengeTargets(m);
        if (ct.length && x.might(m) >= 2 && ct.some(t => x.S(m).f + m.w >= x.S(t).f + t.w)) score('Heroic Challenge', 1.05);
        const f = G.fights.find(f => f[side].includes(m.id)); if (!f) { if (pick) { const val = pick.v * W(side, 'heroicUse') - .6 + noise(side) * .2; if (val > .25) dec[m.id] = pick.h; } continue; }
        const ours = f[side].map(i => G.models[i]).filter(o => o.alive), theirs = f[x.other(side)].map(i => G.models[i]).filter(o => o.alive);
        const aD = ours.reduce((s, o) => s + attacksOf(o, o.st.charged, theirs), 0) + f.sup[side].length, bD = theirs.reduce((s, o) => s + attacksOf(o, o.st.charged, ours), 0) + f.sup[x.other(side)].length;
        const fa = Math.max(...ours.map(o => x.S(o).f)), fb = Math.max(...theirs.map(o => x.S(o).f));
        const pWin = duelWin(aD, fa, bD, fb), foeD = Math.min(...theirs.map(o => x.partD(o, 'rider')));
        const others = r => en.some(e => !theirs.includes(e) && x.edge(m, e) <= r), wounds = theirs.reduce((s, o) => s + o.w, 0);
        // “For Erebor!”: once per game for free, so keep it for a Combat he should win and clear, with another enemy in reach
        if (x.ereborFree(m, 'Heroic Combat') && opts.includes('Heroic Combat') && pWin >= .6 && wounds <= Math.max(1, aD - 1) && wounds <= 3 && others(8)) { dec[m.id] = 'Heroic Combat'; continue; }
        if (fb >= fa) score('Heroic Strike', 1.2);
        if (pWin < .4 && m.w <= 2) score('Heroic Defence', 1.3);
        if (pW(strengthOf(m), foeD) <= 1 / 3 && pWin >= .45) score('Heroic Strength', 1.0);
        if (pWin >= .7 && wounds <= 2 && others(6)) score('Heroic Combat', 1.1);
      }
      if (phase === 'fight' && (x.flag(m, 'demon') || x.flag(m, 'narsil')) && opts.includes('Heroic Combat')) { dec[m.id] = 'Heroic Combat'; continue; }
      if (!pick) continue;
      const cost = pick.h === 'Heroic March' || pick.h === 'Heroic Defence' ? Math.min(1, x.heroicCost(m, pick.h)) : 1, after = x.might(m) - cost;
      const val = pick.v * W(side, 'heroicUse') - cost * (.35 + .25 * W(side, 'mightKeep')) - (after < 1 ? .25 : 0) + noise(side) * .2;
      if (val > .25) dec[m.id] = pick.h;
    }
    if (first && !dec[first.m.id]) dec[first.m.id] = 'Heroic Move';   // one Hero is enough: his friends go With Him
    // a free Heroic Combat (Lurtz in his own army) is declared whenever nothing better was chosen
    for (const { m, opts } of list) if (phase === 'fight' && !dec[m.id] && opts.includes('Heroic Combat') && x.heroicCost(m, 'Heroic Combat') === 0 && !x.ereborFree(m, 'Heroic Combat')) dec[m.id] = 'Heroic Combat';
    // Balin's Last Stand: a free Heroic Defence too
    for (const { m, opts } of list) if (phase === 'fight' && !dec[m.id] && opts.includes('Heroic Defence') && x.heroicCost(m, 'Heroic Defence') === 0) dec[m.id] = 'Heroic Defence';
    return dec;
  },
  /* The Black Arrow: for a Monster, a War Beast or a Hero of some weight, or for any target from turn 5 */
  blackArrow(m, t) { const x = E(); return x.isMonster(t) || !!x.flag(t, 'warBeast') || (x.isHero(t) && x.U(t).pts >= 80) || x.G.turn >= 5; },
  /* Dubious Counsel (Alfrid). counselWorth: what result k is worth on t */
  counselWorth(t, k) {
    const x = E(), [M0, W0] = x.U(t).mwf, foes = x.foesOf(t.side), close = foes.some(e => x.edge(e, t) <= x.S(t).mv + 2);
    return k === 1 ? (t.M > 0 ? -.7 : 0) : k === 2 ? (t.W < W0 ? .35 : 0) : k === 3 ? (close ? .15 * x.S(t).a : 0) : k === 4 ? (x.G.sides[t.side].broken ? .8 : .05) : k === 5 ? (close ? .3 + .1 * x.S(t).a : 0) : t.M < M0 ? 1.4 : 0;
  },
  counselBest(m, t, nat, can) { return can.map(k => ({ k, v: AI.counselWorth(t, k) - .2 * Math.abs(k - nat) })).sort((a, b) => b.v - a.v)[0]; },
  counselWho(m, list) {
    const w = E().will(m), odds = t => [1, 2, 3, 4, 5, 6].reduce((s, n) => s + AI.counselBest(m, t, n, [1, 2, 3, 4, 5, 6].filter(k => Math.abs(k - n) <= w)).v, 0) / 6;
    const best = list.map(t => ({ t, v: odds(t) })).sort((a, b) => b.v - a.v)[0]; return best && best.v > .1 ? best.t : null;
  },
  counselWhat(m, t, nat, can) { return AI.counselBest(m, t, nat, can).k; },
  /* Do not talk to me of Dragon fire (Thranduil): Terror pays when enemies who have yet to move can reach him; on foot it also breaks up a crowd round him */
  dragonFire(m) {
    const x = E(), foes = x.foesOf(m.side).filter(o => !x.engaged(o) && !x.flag(o, 'fearless')), near = x.isCav(m) ? 0 : x.dragonFireFoes(m).filter(o => !x.flag(o, 'fearless')).length;
    const reach = foes.filter(o => o.st.act !== 2 && x.edge(o, m) <= x.S(o).mv + 1).length;
    return near >= 3 || (reach >= 3 && x.will(m) > 1);
  },
  /* Moneybags: worth a Will Point when two or more of his men are fighting. His last point also feeds Everyone has a Price, so that one needs more */
  moneybags(m, men) { return men.length >= (E().will(m) > 1 ? 2 : 5); },
  /* The Master's Coin: Braga's own Will only matters once it is gone (Captain of the Guard) */
  masterCoin(m, b) { const x = E(); return x.will(m) >= 3 && x.will(b) < 1; },
  /* Orcrist (Assault on Ravenhill): Thorin gets it when he has Orcs before him and Legolas has nobody better to use it on */
  throwOrcrist(l, t) {
    const x = E(), foes = m => x.foesOf(m.side).filter(e => x.touching(e, m)), prey = m => foes(m).filter(e => x.baneVs(l, e)).reduce((n, e) => Math.max(n, e.w), 0);
    return prey(t) ? prey(t) >= prey(l) : !foes(l).length;
  },
  /* A Bond Forged in War, The Heirs to the Kingdoms (Defenders of Erebor): take the free Heroic Combat when his side can slay all it fights */
  royalBond(h, f) {
    const x = E(), G = x.G, live = s => f[s].map(i => G.models[i]).filter(o => o.alive), ours = live(h.side), theirs = live(x.other(h.side));
    return theirs.reduce((s, o) => s + o.w, 0) <= ours.reduce((s, o) => s + attacksOf(o, o.st.charged, theirs), 0) + f.sup[h.side].length;
  },
  /* Cool-headed (Thorin III): answer a Heroic Strike in his own Combat with one of his own */
  coolHeaded(m, now, opts, said) {
    const x = E(), f = x.G.fights.find(f => f[m.side].includes(m.id));
    return f && opts.includes('Heroic Strike') && said.some(o => o.h === 'Heroic Strike' && f[x.other(m.side)].includes(o.m.id)) ? 'Heroic Strike' : now;
  },
  /* Drums in the Deep: beat them once fights are close (3+ Moria Goblins within 8" of an enemy), or late in the game */
  drumsDeep(side) { const x = E(), foes = x.foesOf(side); return x.G.turn >= 8 || x.alive(side).filter(m => x.U(m).kw.includes('Moria Goblin') && foes.some(o => x.edge(m, o) <= 8)).length >= 3; },
  /* Stoic Defence (Army of Dale): stand firm when enough enemies are close enough to come to the line by themselves */
  stoicDefence(side) {
    const x = E(), mine = x.alive(side).filter(m => !m.engine), foes = x.foesOf(side).filter(e => !e.engine);
    const near = foes.filter(e => mine.some(m => x.edge(e, m) <= x.S(e).mv)).length;
    return near >= Math.max(4, Math.min(foes.length, mine.length) * .5);
  },
  /* Invoke the Bruinen: the best spot once it catches enough (worth about one model swept away), or anything from turn 8 */
  bruinen(side, spots) { const x = E(), b = spots[0]; return b && (b.score >= 1 || x.G.turn >= 8) ? b : null; },
  /* Uglúk: slay an Orc Warrior when enough Uruk-hai are about to fight, or any Warrior when the army is Broken (Head Taker) */
  ugluk(m, orcs, anyW, broken) {
    const x = E(), en = x.foesOf(m.side);
    const keen = x.alive(m.side).filter(o => x.U(o).kw.includes('Uruk-hai') && x.edge(o, m) <= 6 && (x.engaged(o) || en.some(e => x.edge(o, e) <= x.S(o).mv + 2))).length;
    const cheap = l => l.slice().sort((a, b) => (a.gear.banner ? 1 : 0) - (b.gear.banner ? 1 : 0) || x.U(a).pts - x.U(b).pts)[0];
    if (orcs.length && (keen >= 4 || (broken && keen >= 1))) return { k: 'meat', id: cheap(orcs).id };
    if (broken && anyW.length) { const c = cheap(anyW.filter(o => x.U(o).kw.includes('Orc')).length ? anyW.filter(o => x.U(o).kw.includes('Orc')) : anyW); return { k: orcs.includes(c) ? 'meat' : 'head', id: c.id }; }
    return null;
  },
  forFrodo() { const x = E(), ar = x.alive('good').find(m => m.uid === 'aragorn'); if (!ar) return false; return x.alive('good').filter(m => x.engaged(m) && x.edge(ar, m) <= 6).length >= 3; },
  /* Gríma's place at deployment: beside the enemy Hero with the most Might, where his whispering costs them most; else with Saruman */
  traitorMove,
  traitor(g, hs) { const x = E(), h = hs.slice().sort((a, b) => x.might(b) - x.might(a))[0]; return h && x.might(h) >= 2 ? h.id : null; },
  /* hurl a throwing weapon before charging, unless a friend stands in the way or the target is in a fight */
  throwOnCharge(m, e, info) {
    if (info.eng) return false;
    // Lurtz keeps his shield for a charge on a Hero or a model worth knocking down
    if (m.gear.missile === 'shieldthrow') { const x = E(); return x.isHero(e) || x.U(e).pts >= 20; }
    if (info.inway.some(o => o.side === m.side)) return false;
    return true;
  },
  flameTarget(b, near) {
    const x = E(), G = x.G, side = b.side;
    const t = near.slice().sort((a, c) => value(c, side) - value(a, side))[0];
    if (near.some(o => x.isHero(o)) || G.turn >= 3 || b.w < b.wMax || near.length >= 3) return t;
    return null;
  },
  watcherSpot(w) {
    const x = E(), side = w.side, en = x.foesOf(side);
    let best = null;
    for (const e of en) for (let a = 0; a < 12; a++) {
      const d = e.r + w.r + 1.15 + (a % 3) * .6, px = e.x + Math.sin(a / 12 * Math.PI * 2) * d, pz = e.z + Math.cos(a / 12 * Math.PI * 2) * d;
      if (x.tentacleSpot(w, px, pz)) continue;
      const spot = { x: px, z: pz, r: w.r };
      let v = 0;
      for (const o of en) {
        const dd = x.edge(spot, o);
        if (dd <= 6) v += (x.isHero(o) ? 1.2 : 1) * (o.gear.missile ? 1.4 : 1) * (x.engaged(o) ? .6 : 1);
        if (!x.engaged(o) && dd <= x.S(o).mv + 1) v -= .55 * (x.isHero(o) ? 1.6 : 1);   // who could charge it next
      }
      v += Math.min(1.2, x.alive(side).filter(f => x.edge(spot, f) <= 6).length * .2);
      if (!best || v > best.v) best = { x: px, z: pz, v };
    }
    return best;
  },
  /* Master of the Dark Wild: let a Beast take the Wound when the Hero is in danger of dying */
  darkWild(h, beasts) { const b = beasts.filter(o => o.alive).sort((p, q) => q.w - p.w)[0]; return b && (b.w > 1 || h.w <= 1) ? b : null; },
  /* "I will not part with a single coin!": give the gold to tough, cheap models that can keep away from Smaug */
  goldBearers(pool, n) {
    const x = E();
    const score = m => (x.isHero(m) ? -2 : 0) + x.S(m).d * .3 + x.S(m).mv * .15 + (m.gear.missile ? .4 : 0) - (x.isCav(m) ? 3 : 0) + Math.random() * .2;
    return pool.slice().sort((a, b) => score(b) - score(a)).slice(0, n).map(m => m.id);
  },
  /* Callous Leadership: worth it when several Goblins fight this turn */
  callous(d, near) { const x = E(); return near.filter(o => x.engaged(o)).length >= 3 || x.G.turn >= 8; },
  /* Durbûrz's Will: when a mass of Goblins is still a little too far from the enemy */
  will(m) {
    const x = E(), side = m.side, en = x.foesOf(side); if (!en.length) return false;
    const gob = x.alive(side).filter(o => x.kwHas(o, 'Moria Goblin') && !x.engaged(o) && !o.st.act);
    const close = gob.filter(o => { const d = Math.min(...en.map(e => x.edge(o, e))); return d > x.S(o).mv && d <= x.S(o).mv + 2; }).length;
    return close >= 4 || (gob.length >= 6 && close >= 2 && x.G.turn >= 3);
  },
  palantir() { const x = E(); const close = x.alive('evil').some(m => x.alive('good').some(e => x.edge(m, e) <= 8)); return close || Math.random() < .15; },
  /* Surprise Attack (Azog): when acting first lets several of his models charge, or the enemy has a Hero who might act before him */
  surpriseAttack(side) {
    const x = E(), en = x.foesOf(side), mine = x.alive(side).filter(m => !x.engaged(m) && en.some(e => x.edge(m, e) <= x.moveBudget(m))).length;
    return mine >= 3 || (mine >= 1 && x.G.turn >= 5);
  },
  deceit(foes) { const x = E(); return foes.slice().sort((a, b) => (b.general ? 10 : 0) + x.will(b) - ((a.general ? 10 : 0) + x.will(a)))[0].id; },
  choosePriority(side) {
    const x = E(), mine = x.alive(side), theirs = x.foesOf(side), targg = mine.find(m => x.flag(m, 'dunCommander'));
    // Dunlending Commander: giving Priority away pays when General Targg has his men around him and the enemy is close
    const led = targg ? mine.filter(m => !x.isHero(m) && x.kwHas(m, 'Dunland') && x.edge(m, targg) <= 6 && theirs.some(e => x.edge(m, e) <= 8)).length : 0;
    const reachOf = (a, b) => a.filter(m => !x.engaged(m) && b.some(e => x.edge(m, e) <= x.moveBudget(m))).length;
    const shooters = arr => arr.filter(m => m.gear.missile).length;
    const s = W(side, 'priority') + .15 * (reachOf(mine, theirs) - reachOf(theirs, mine)) + (shooters(mine) > shooters(theirs) ? .15 : 0) - Math.min(.4, led * .05) + noise(side) * .3;
    return s > 0 ? side : x.other(side);
  },

  /* ---------- learning ---------- */
  beginGame(ctrl, isTraining) {
    training = isTraining;
    if (isTraining) return;
    play = {};
    const lv = level();
    for (const s of ['good', 'evil']) if (ctrl[s] === 'ai') {
      const eps = Object.fromEntries(KEYS.map(k => [k, gauss()]));
      const scale = brain.sigma * .6 * lv.explore;
      play[s] = { eps, scale, w: Object.fromEntries(KEYS.map(k => [k, clampW(k, temper(k) + eps[k] * scale * span(k))])) };
    }
  },
  /* the style of play the NPC chose for this battle goes along with a saved battle */
  keep: () => play,
  restore(p, ctrl) { if (p && Object.keys(p).length) { training = false; play = p; } else AI.beginGame(ctrl, false); },
  endGame(over, ctrl, turns) {
    if (training) { lastResult = over; return; }
    const ai = ['good', 'evil'].filter(s => ctrl[s] === 'ai');
    if (ai.length !== 1) return;
    const s = ai[0], o = s === 'good' ? 'evil' : 'good';
    const r = (over.win === s ? 1 : over.win === o ? -1 : 0) + .04 * (over.vp[s] - over.vp[o]);
    const P = play[s]; if (!P) return;
    const lr = .2;
    for (const k of KEYS) { const step = Math.max(-.08 * span(k), Math.min(.08 * span(k), lr * r * P.eps[k] * P.scale * span(k))); brain.w[k] = clampW(k, brain.w[k] + step); }
    brain.gen++;
    if (over.win === s) brain.vsHuman.w++; else if (over.win === o) brain.vsHuman.l++; else brain.vsHuman.d++;
    const exp = 1 / (1 + 10 ** ((1000 - brain.rating) / 400)), score = over.win === s ? 1 : over.win === o ? 0 : .5;
    brain.rating = Math.round(brain.rating + 32 * (score - exp));
    brain.sigma = Math.max(.08, Math.min(.4, brain.sigma * (score === 1 ? .96 : 1.04)));
    brain.history.push({ t: Date.now(), vs: 'you', side: s, r: Math.round(r * 100) / 100, vp: [over.vp[s], over.vp[o]], gen: brain.gen });
    if (brain.history.length > 120) brain.history = brain.history.slice(-120);
    save();
  },
  /* training: mirrored variations play each other on both sides */
  async train(n, roster, onStep, shouldStop) {
    for (let i = 0; i < n && !shouldStop(); i++) {
      const eps = Object.fromEntries(KEYS.map(k => [k, gauss()])), sc = brain.sigma;
      const mk = sign => Object.fromEntries(KEYS.map(k => [k, clampW(k, brain.w[k] + sign * eps[k] * sc * span(k))]));
      let total = 0;
      for (const plusSide of ['good', 'evil']) {
        if (shouldStop()) break;
        play = { [plusSide]: { w: mk(1) }, [plusSide === 'good' ? 'evil' : 'good']: { w: mk(-1) } };
        const over = await new Promise(res => {
          const r = JSON.parse(JSON.stringify(roster)); r.ctrl = { good: 'ai', evil: 'ai' }; r.maxTurns = 10;
          window.startGame(r, { fast: true, training: true, onOver: res });
        });
        const o = plusSide === 'good' ? 'evil' : 'good';
        total += (over.win === plusSide ? 1 : over.win === o ? -1 : 0) + .04 * (over.vp[plusSide] - over.vp[o]);
        brain.selfGames++;
        onStep && onStep(i, plusSide, over);
      }
      const g = total / 2, lr = .35;
      for (const k of KEYS) brain.w[k] = clampW(k, brain.w[k] + lr * g * eps[k] * sc * span(k));
      brain.gen++;
      brain.history.push({ t: Date.now(), vs: 'self', r: Math.round(g * 100) / 100, gen: brain.gen });
      if (brain.history.length > 120) brain.history = brain.history.slice(-120);
      save();
    }
    training = false; play = {};
  }
};
let lastResult = null;
AI._dbg = { chargeValue, bestCharge, bestMove, posValue, duelWin, pW, spellOptions, lightningPoint, lightningRisk, candidates, plan, goals, value, combatWorth, trapsAt, noise };
window.AI = AI;
}
