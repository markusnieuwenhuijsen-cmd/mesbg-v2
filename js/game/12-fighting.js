/* War Table – rules engine, part 12 of 16: the Fight Phase, Strikes, Brutal Power Attacks and the end of the game. The parts share their names and load in this order (index.html). */
/* ---------- fight phase ---------- */
/* Swap with Me (Grinnah): at the start of the Fight Phase he may swap places with a friendly Goblin on a 25 mm base within 3". The NPC takes him out of a Combat he would rather not fight */
async function swapWithMe() {
  for (const g of alive().filter(m => flag(m, 'swapWithMe') && !m.fx.transfix && !m.paralysed && !hiddenM(m))) {
    const pool = alive(g.side).filter(o => o !== g && kwHas(o, 'Goblin') && footBase(o) === 25 && !isCav(o) && o.on == null && !hiddenM(o) && edge(o, g) <= 3 + 1e-6 && (engaged(o) || engaged(g))); if (!pool.length) continue;
    let o = null;
    if (isAI(g.side)) {
      const foes = engaged(g) ? alive(other(g.side)).filter(e => touching(e, g)) : [];
      if (foes.length > 1 || foes.some(e => isHero(e) || isMonster(e) || isCav(e))) o = pool.filter(q => !engaged(q) && !isHero(q))[0] || null;
    } else o = G.models[+(await ask(`<h3>Swap with Me</h3><p>Grinnah may swap places with a friendly Goblin within 3″ before the Heroic Actions. ${engaged(g) ? 'He is in combat now.' : 'He is not in combat now.'}</p><div class="btnrow col">${whoBtns(pool)}<button class="seal" data-v="n">He stays where he is</button></div>`, g.side)).v] || null;
    if (!o || !pool.includes(o)) continue;
    [g.x, o.x] = [o.x, g.x]; [g.z, o.z] = [o.z, g.z]; [g.rot, o.rot] = [o.rot, g.rot];
    snap(g); snap(o); G.ver++; log(`Swap with Me: Grinnah and ${nm(o)} swap places.`, g.side); pairCombats(); refresh();
  }
}
async function startFightPhase() {
  G.phase = 'fight'; G.cur = null; G.active = G.priority;
  for (const m of G.models) if (m.gear.missile === 'shieldthrow') aimShield(m, false);   // a shield that was aimed but not thrown
  refresh();
  await seepingDecay();
  pairCombats();
  await callousLeadership();
  await crownFire();
  await wraithWills('fight');
  await timeOfTheOrc();
  await dunlendingWarCry();
  await lethalToxins();
  await deathCry();
  await combatSynergy('fight');
  await throwOrcrist();
  await moneybags();
  await swapWithMe();
  await wolfHowl();
  const dec = await declareHeroics('fight');
  // a Hero who declares a Heroic Action in the Fight Phase cannot Support in it (Rules Manual p.104)
  for (const id of Object.keys(dec)) G.models[id].st.fightHeroic = 1;
  if (G.fights.some(f => f.sup.good.concat(f.sup.evil).some(i => dec[i]))) pairCombats();
  for (const [id, h] of Object.entries(dec)) {
    const m = G.models[id];
    if (h === 'Heroic Strike') { m.fx.hstrikeDue = 1; log(`${nm(m)} declares Heroic Strike: D3 added to his Fight at the start of his first Combat.`, m.side); }
    if (h === 'Heroic Strength') m.fx.hstrength = 1;
    if (h === 'Heroic Defence') m.fx.hdefence = 1;
    if (h === 'Heroic Combat') { const fm = m.on != null && G.models[m.on] ? G.models[m.on] : m; /* a rider fights through his War Beast */ const f = G.fights.find(f => !f.done && (f.good.includes(fm.id) || f.evil.includes(fm.id))); if (f) f.hc = (f.hc || []).concat(m.id); }
  }
  for (const id of Object.keys(dec)) if (dec[id] === 'Heroic Combat' && G.models[id].st.bond != null) { const f = G.fights.find(f => !f.done && f.hc && f.hc.includes(+id)); if (f) { joinAfter(f, G.models[id], G.models[id].st.bond, G.models[id].st.bondRule); if (G.models[id].st.hunt) f.hunt = 1; } }
  for (const id of Object.keys(dec)) if (dec[id] === 'Heroic Combat') { const m = G.models[id], t = kingsProtector(m), f = t && G.fights.find(f => !f.done && f.hc && f.hc.includes(+id)); if (f) joinAfter(f, m, t.id, 'The King’s Protector'); }
  await letHimGoDeclare(dec);
  for (const [id, h] of Object.entries(dec)) if (h === 'Heroic Challenge') await issueChallenge(G.models[id], G.models[id].st.revenge != null ? G.models[G.models[id].st.revenge] : null);
  for (const m of alive()) { const bk = bondKiller(m); if (bk) await issueChallenge(m, bk); }   // Unbreakable Bond: a free Challenge against the slayer of the brother
  for (const m of alive()) if (flag(m, 'ironskin') && !m.fx.hdefence && G.fights.some(f => f[m.side].includes(m.id) && f[other(m.side)].some(i => isHero(G.models[i])))) { m.fx.hdefence = 1; log(`${nm(m)}: Ironskin – a free Heroic Defence.`, m.side); }
  await savvyFighters(dec);
  await demolitions();
  if (!G.fights.length) log('No fights this turn.');
  refresh();
}
/* the defended position a fight is over, if any. safe: nobody else reaches either of them on his own side, so the Barrier counts;
   cross: the attacker may take the place of a defender he slays (Rules Manual p.55-56) */
function barrierOf(f) {
  for (const L of G.links || []) {
    if (!linkOn(L)) continue;
    const a = G.models[L.a], d = G.models[L.d];
    if (!f[a.side].includes(a.id) || !f[d.side].includes(d.id)) continue;
    const foesOfA = f[d.side].some(i => i !== d.id && G.models[i].alive && touching(G.models[i], a)), foesOfD = f[a.side].some(i => i !== a.id && G.models[i].alive && touching(G.models[i], d));
    return { a, d, what: L.door ? 'doorway' : levelAt(d.x, d.z) ? 'ledge' : 'barrier', x: d.x, z: d.z, safe: !d.prone && !foesOfA && !foesOfD, cross: !foesOfA };   // a Prone model never defends a Barrier (Rules Manual p.39)
  }
  return null;
}
function pairCombats(spent, done) {
  const ms = alive().filter(m => engaged(m)), adj = new Map(ms.map(m => [m.id, []]));
  for (const a of ms) for (const b of ms) if (a.id < b.id && a.side !== b.side && touching(a, b)) { adj.get(a.id).push(b.id); adj.get(b.id).push(a.id); }
  const seen = new Set(), comps = [];
  for (const m of ms) { if (seen.has(m.id)) continue; const ids = [], st = [m.id]; seen.add(m.id);
    while (st.length) { const c = st.pop(); ids.push(c); for (const n of adj.get(c)) if (!seen.has(n)) { seen.add(n); st.push(n); } } comps.push(ids); }
  G.fights = [];
  const add = (good, evil) => G.fights.push({ k: G.fights.length, good, evil, done: 0, sup: { good: [], evil: [] }, supOf: {} });   // supOf: which fighter each supporter stands behind
  for (const ids of comps) {
    const g = ids.filter(i => G.models[i].side === 'good'), e = ids.filter(i => G.models[i].side === 'evil');
    if (g.length === 1 || e.length === 1) { add(g, e); continue; }
    const tryRole = (X, Y) => {
      const asg = new Map(X.map(x => [x, []]));
      const match = (x, vis) => { for (const y of adj.get(x)) { if (vis.has(y)) continue; vis.add(y); const owner = [...asg.entries()].find(([, ys]) => ys.includes(y));
        if (!owner) { asg.get(x).push(y); return true; }
        if (owner[1].length > 1) { owner[1].splice(owner[1].indexOf(y), 1); asg.get(x).push(y); return true; }
        if (match(owner[0], vis)) { asg.get(owner[0]).splice(asg.get(owner[0]).indexOf(y), 1); asg.get(x).push(y); return true; } } return false; };
      for (const x of X) if (!match(x, new Set())) return null;
      for (const y of Y) if (![...asg.values()].some(ys => ys.includes(y))) { const xs = adj.get(y).filter(x => asg.has(x)).sort((a, b) => asg.get(a).length - asg.get(b).length); asg.get(xs[0]).push(y); }
      return asg;
    };
    const smaller = g.length <= e.length ? [g, e, 'good'] : [e, g, 'evil'];
    let asg = tryRole(smaller[0], smaller[1]), role = smaller[2];
    if (!asg) { asg = tryRole(smaller[1], smaller[0]); role = other(role); }
    if (!asg) { add(g, e); continue; }
    for (const [x, ys] of asg) role === 'good' ? add([x], ys) : add(ys, [x]);
  }
  // a spear Supports one Combat in each Fight Phase, and none that has been fought already (repairCombats)
  const comb = m => G.fights.find(f => f[m.side].includes(m.id)), fought = f => !!done && f.good.concat(f.evil).every(i => done.has(i));
  for (const [id, s] of spearSupports(spent, o => { const f = comb(o); return !f || fought(f); })) { const f = comb(s.f); f.sup[s.f.side].push(id); f.supOf[id] = s.f.id; }
  // Shieldwall; The Gleaming Horde (Easterlings) gives it on horseback too, to Heroes without a shield as well
  const sw = m => !m.prone && ((flag(m, 'shieldwall') && hasShield(m) && !isCav(m)) || (flag(m, 'gleaming') && isCav(m) && (hasShield(m) || isHero(m))));
  for (const m of alive()) m.fx.shieldwall = sw(m) && alive(m.side).filter(o => o !== m && sw(o) && touching(o, m)).length >= 2 ? 1 : 0;
  G.ver++;
}
const mType = m => m.gear && (m.gear.hammer || m.gear.halberd || m.gear.hahGear || m.gear.orcrist) ? 'hah' : m.gear && m.gear.noHah ? 'hand' : U(m).melee.type === 'twin' && isCav(m) ? 'hand' : U(m).melee.type; // Twin Elven Blades only on foot
/* Mattock (Tabletop Admiral): a two-handed weapon whose bearer may, having won the Duel, try to knock one enemy down instead of making Strikes */
const hasMattock = m => !!(U(m).melee.mattock || m.gear.mattock);
/* Grasper & Keeper (Dwalin): +1 Attack (counted in S) while he uses them, so not in a Combat he fights two-handed */
const grasperOff = (m, twoHanded) => m.gear.grasper && twoHanded ? 1 : 0;
const hasShield = m => !!(m.gear.shield || (U(m).shieldBase && !m.noShield));
/* Shield Throw (Lurtz): once per game, while he still carries his shield */
const shieldReady = m => !!(flag(m, 'shieldThrow') && m.gear.shield && !m.gear.shieldThrown);
function shieldShootable(m) {
  if (m.gear.missile === 'shieldthrow') return !canShoot(m);
  if (!shieldReady(m)) return false;
  const k = m.gear.missile; m.gear.missile = 'shieldthrow'; const ok = !canShoot(m); m.gear.missile = k; return ok;
}
function aimShield(m, on) {
  if (on && shieldReady(m) && m.gear.missile !== 'shieldthrow') { m.gear.missileKeep = m.gear.missile; m.gear.missile = 'shieldthrow'; }
  if (!on && m.gear.missile === 'shieldthrow') { m.gear.missile = m.gear.missileKeep; delete m.gear.missileKeep; }
  G.ver++;
}
const canShieldWith = m => hasShield(m) || m.gear.woodSpear || (flag(m, 'pikeShield') && m.gear.pike) || flag(m, 'shieldBlades') || (flag(m, 'knifeShield') && !m.st.knivesOut) || flag(m, 'defendWhiteCity');   // Shield of Blades (Dragon Knight); Defend the White City! (Irolas, shields without a shield)   // Shield of Blades (Dragon Knight)
/* Heroes whom the models of their people treat as a banner, per army: the keyword and the range */
const LORD_BANNERS = { AT: { thror: { kw: 'Erebor', r: 6 } }, ED: { thror: { kw: 'Erebor', r: 3 }, girion: { kw: 'Dale', r: 3 } }, SL: { bard: { kw: 'Lake-town', r: 6, others: 1, not: 'alfrid' } } };
/* Banners (Rules Manual p.80): a friendly model within range of a standing banner, with Line of Sight to it, that is in
   the Combat or Supporting in it lets one model of the Combat re-roll one Duel dice. A banner that only affects models
   with some keyword (Imrahil for Dol Amroth, a Bear for Beornings) needs one of those models in range itself, and only
   those models may re-roll. Returns the ids of the models whose dice may be re-rolled, or null. */
function bannerFor(f, side) {
  const ids = f[side].concat(f.sup[side]), out = new Set(), all = () => ids.forEach(i => out.add(i));
  if (ids.some(i => mGoblin(G.models[i])) && (drumsDeep(side) || liveProps().some(o => o.kind === 'drum' && o.owner === side && drumPlaying(o) && ids.some(i => mGoblin(G.models[i]) && Math.hypot(G.models[i].x - o.x, G.models[i].z - o.z) <= 18 + G.models[i].r)))) all();
  const imr = alive(side).find(b => flag(b, 'dolAmrothBanner') && !b.prone);
  if (raisedBanner(side, 'dolguldur')) for (const i of ids) if (kwHas(G.models[i], 'Gundabad')) out.add(i);   // Raise the Banners: the Banner of Dol Guldur
  if (imr) for (const i of ids) { const o = G.models[i]; if (o !== imr && kwHas(o, 'Dol Amroth') && edge(imr, o) <= 6 && canSee(o, imr)) out.add(i); }
  // Rule Through Fear (the Dark Marshal): friendly Warriors treat him as a banner with a range of 6"
  for (const dm of alive(side).filter(b => b.fx.ruleFear && !b.prone)) for (const i of ids) { const o = G.models[i]; if (!isHero(o) && edge(dm, o) <= 6 && (o === dm || canSee(o, dm))) out.add(i); }
  // The Great Eye: friendly models treat the Great Eye Marker as a banner (3")
  for (const o of liveProps().filter(o => o.kind === 'greatEye' && o.owner === side)) for (const i of ids) { const q = G.models[i]; if (Math.hypot(q.x - o.x, q.z - o.z) - q.r - o.r <= 3 + 1e-6) out.add(i); }
  // Herald of Victory: friendly Easterlings treat Amdûr as a banner (6" once he has slain the enemy General)
  for (const h of alive(side).filter(b => flag(b, 'herald') && !b.prone)) for (const i of ids) { const o = G.models[i]; if (kwHas(o, 'Easterling') && edge(h, o) <= (h.heraldWon ? 6 : 3) && (o === h || canSee(o, h))) out.add(i); }
  // Claim the Throne: once the enemy General fell near him, friendly Dunland models treat Freca as a banner (6″)
  for (const h of alive(side).filter(b => b.throne && !b.prone)) for (const i of ids) { const o = G.models[i]; if (kwHas(o, 'Dunland') && edge(h, o) <= 6 && (o === h || canSee(o, h))) out.add(i); }
  // Commanding Bellow (Corsair Fleets): friendly Corsairs treat a Corsair Bo'sun as a banner (3"). A Hero bearer passes nothing on (Rules Manual p.80)
  for (const i of ids) { const o = G.models[i]; if (kwHas(o, 'Corsair') && alive(side).some(b => flag(b, 'commandingBellow') && !b.prone && edge(b, o) <= 3 && (b === o || canSee(o, b)))) out.add(i); }
  // “Batter and beat” (the Goblin King): other friendly Goblins treat him as a banner (6″, Line of Sight)
  for (const i of ids) { const o = G.models[i]; if (singing(o, 'batter') && alive(side).some(b => b.uid === 'goblin_king' && !b.prone && canSee(o, b))) out.add(i); }
  // Followers of the Bear: a Beorning treats a friendly Bear model as a banner
  for (const i of ids) { const o = G.models[i]; if (flag(o, 'bearFollower') && alive(side).some(b => b !== o && kwHas(b, 'Bear') && !b.prone && edge(b, o) <= 3 && canSee(o, b))) out.add(i); }
  // Westfold Redshields treat Erkenbrand as a banner (3", Line of Sight)
  for (const b of alive(side).filter(b => b.uid === 'erkenbrand' && !b.prone)) for (const i of ids) { const o = G.models[i]; if (o.gear.redshield && edge(b, o) <= 3 && canSee(o, b)) out.add(i); }
  // Friendly Erebor models treat Thrór as a banner: 6" in the Army of Thrór, the usual 3" in Erebor & Dale, where Dale models treat Girion as one (Lords of the Kingdoms). Line of Sight
  for (const b of alive(side).filter(b => !b.prone)) {
    const L = LORD_BANNERS[armyOf(b)] && LORD_BANNERS[armyOf(b)][b.uid]; if (!L) continue;
    for (const i of ids) { const o = G.models[i]; if (kwHas(o, L.kw) && o.uid !== L.not && edge(b, o) <= L.r && (o === b ? !L.others : canSee(o, b))) out.add(i); }
  }
  // Stoic Command (Halls of Thranduil): friendly Warriors treat the General as a banner (3″, Line of Sight)
  for (const b of alive(side).filter(b => b.general && armyOf(b) === 'HT' && !b.prone)) for (const i of ids) { const o = G.models[i]; if (!isHero(o) && edge(b, o) <= 3 && canSee(o, b)) out.add(i); }
  // Moneybags: the men he paid this turn treat the Master of Lake-town as a banner (3″, Line of Sight)
  for (const i of ids) { const o = G.models[i], b = o.st.moneybags != null ? G.models[o.st.moneybags] : null; if (b && b.alive && !b.prone && edge(b, o) <= 3 && canSee(o, b)) out.add(i); }
  // Du Bekar (Thorin, King Under the Mountain): friendly Dwarves treat him as a banner (3″, Line of Sight)
  for (const b of alive(side).filter(b => flag(b, 'duBekar') && !b.prone)) for (const i of ids) { const o = G.models[i]; if (kwHas(o, 'Dwarf') && edge(b, o) <= 3 && (o === b || canSee(o, b))) out.add(i); }
  // Official Meals (Bill the Pony): friendly Fellowship models treat Bill as a banner (3″, Line of Sight)
  for (const b of alive(side).filter(b => b.uid === 'bill' && !b.prone)) for (const i of ids) { const o = G.models[i]; if (o !== b && armyOf(o) === 'FP' && edge(b, o) <= 3 && canSee(o, b)) out.add(i); }
  for (const i of ids) if (fireBanner(G.models[i])) out.add(i);   // The Campfire (The Three Trolls)
  if (alive(side).some(b => !b.prone && (b.gear.banner || flag(b, 'bannerRange')) && ids.some(i => { const o = G.models[i], rng = flag(b, 'bannerRange') || (b.gear.banner && flag(b, 'standard')) || 3; return edge(b, o) <= rng && (b === o || canSee(o, b)); }))) all();
  return out.size ? out : null;
}
const readied = foes => foes.some(o => flag(o, 'readied') || alive(o.side).some(r => flag(r, 'readied') && !engaged(r) && touching(r, o)));
const chargeBonus = m => !!(m.st.charged && (flag(m, 'monstrousCharge') || flag(m, 'chariot')));   // +1 Attack beside that of Cavalry
/* Yanad Durinul (The Iron Hills): friendly Infantry in base contact with two or more other friendly Infantry re-roll natural 1s To Wound in Strikes */
const onFoot = m => m.on == null && !m.engine && !isCav(m) && !flag(m, 'chariot') && !flag(m, 'warBeast');
const yanad = w => armyOf(w) === 'IH' && onFoot(w) && alive(w.side).filter(o => o !== w && onFoot(o) && touching(o, w)).length >= 2;
/* Ruthless Assault (Army of Gothmog): Orcs re-roll natural 1s To Wound in Strikes against a Trapped model */
const ruthlessAssault = (w, t, trapped) => armyOf(w) === 'AOG' && kwHas(w, 'Orc') && trapped.has(t.id);
/* Army of Erebor. Wall of Steel: a Supporting model has +1 To Wound in Strikes. Like Father, Like Son: Gimli and Glóin within 3" of each other re-roll failed To Wound rolls in Strikes */
const wallOfSteel = s => armyOf(s) === 'AE' ? 1 : 0;
const FATHER_SON = { gimli: 'gloin_ch', gloin_ch: 'gimli' };
const fatherSon = w => armyOf(w) === 'AE' && !!FATHER_SON[w.uid] && alive(w.side).some(o => o.uid === FATHER_SON[w.uid] && edge(o, w) <= 3);
const cavCharging = (m, foes) => isCav(m) && m.st.charged && !m.st.overCharge && !m.st.chargeTerrain && !m.fx.transfix && foes.every(o => !isCav(o) && kwHas(o, 'Infantry')) && !readied(foes);
/* the Extra Attack of a charge. Savage Charge (Wolves of Isengard): Cavalry keep it against enemy Cavalry too; Knock to the Ground stays as it is */
const cavExtra = (m, foes) => cavCharging(m, foes) || armyOf(m) === 'WI' && isCav(m) && m.st.charged && !m.st.overCharge && !m.st.chargeTerrain && !m.fx.transfix && foes.every(o => isCav(o) || kwHas(o, 'Infantry')) && !readied(foes);
/* opens a fight and returns a promise that resolves when it is closed */
/* ---------- showing a fight on the board ---------- */
const fightG = new THREE.Group(); scene.add(fightG);
let focusF = null;
function fightMembers(f) {
  const al = ids => ids.map(i => G.models[i]).filter(m => m && m.alive);
  return { good: al(f.good), evil: al(f.evil), sg: al(f.sup.good), se: al(f.sup.evil) };
}
function drawFight(f, strong) {
  clearG(fightG); if (!f || !G) return;
  const F = fightMembers(f);
  const ring = (m, col, w) => { for (let k = 0; k < w; k++) fightG.add(loop3(m.x, m.z, m.r + .1 + k * .06, col, .95 - k * .2)); };
  for (const m of F.good) ring(m, 0x4f8ae0, strong ? 3 : 2);
  for (const m of F.evil) ring(m, 0xe0533c, strong ? 3 : 2);
  for (const m of F.sg.concat(F.se)) ring(m, 0x9fe08a, 2);
  for (const a of F.good) for (const b of F.evil) if (touching(a, b)) {
    const y = Math.max(heightAt(a.x, a.z), heightAt(b.x, b.z)) + .9;
    fightG.add(line3([new V(a.x, y, a.z), new V(b.x, y, b.z)], 0xffe2a0, .95));
    fightG.add(line3([new V(a.x, y + .03, a.z), new V(b.x, y + .03, b.z)], 0xffe2a0, .6));
  }
  for (const s of F.sg.concat(F.se)) { const fr = (s.side === 'good' ? F.good : F.evil).find(o => touching(o, s)); if (fr) fightG.add(line3([new V(s.x, heightAt(s.x, s.z) + .7, s.z), new V(fr.x, heightAt(fr.x, fr.z) + .7, fr.z)], 0x9fe08a, .8)); }
}
function focusFight(f) {
  if (FAST || !f) return;
  focusF = f; drawFight(f, true);
  const all = Object.values(fightMembers(f)).flat(); if (!all.length) return;
  const cx = all.reduce((a, m) => a + m.x, 0) / all.length, cz = all.reduce((a, m) => a + m.z, 0) / all.length;
  const spread = Math.max(2, ...all.map(m => Math.hypot(m.x - cx, m.z - cz) + m.r));
  // keep the viewing direction, come closer; shift the target so the fight sits left of the docked panel
  const dir = camera.position.clone().sub(controls.target); dir.y = 0; if (dir.length() < .1) dir.set(0, 0, 1); dir.normalize();
  const dist = Math.max(9, spread * 3.2), side = new V(dir.z, 0, -dir.x), wide = innerWidth > 900 ? spread * .9 + 1.5 : 0;
  const tgt = new V(cx, heightAt(cx, cz) + .5, cz).addScaledVector(side, wide);
  const pos = tgt.clone().addScaledVector(dir, dist); pos.y = tgt.y + dist * .85;
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  tween(650, k => { const q = ease(k); camera.position.lerpVectors(p0, pos, q); controls.target.lerpVectors(t0, tgt, q); });
  $('modal').classList.add('dock');
  renderMarkers(); renderBadges(); renderHint();
}
function unfocusFight() { focusF = null; clearG(fightG); $('modal').classList.remove('dock'); renderBadges(); }
/* Horn of Gondor (TTA): at the start of a Combat in which Boromir is outnumbered he may blow it; one enemy in the Combat, chosen by its own
   player, takes a Courage Test. If it fails, no Duel Roll is made and Boromir wins. Returns the side that wins this way, or null. */
async function hornOfGondor(f) {
  for (const side of ['good', 'evil']) {
    const foe = other(side), live = s => f[s].map(i => G.models[i]).filter(m => m.alive);
    const b = live(side).find(m => flag(m, 'hornOfGondor') && !m.fx.transfix && !m.paralysed); if (!b || live(foe).length <= live(side).length) continue;
    const pool = live(foe).concat(f.sup[foe].map(i => G.models[i]).filter(m => m.alive));
    if (!isAI(side) && (await ask(`<h3>Horn of Gondor</h3><p>${esc(nm(b))} is outnumbered. Blow the Horn? One enemy in the Combat (its player chooses) takes a Courage Test; if it fails, there is no Duel Roll and Boromir wins.</p><div class="btnrow"><button class="seal" data-v="y">Blow the Horn</button><button data-v="n">No</button></div>`, side)).v !== 'y') continue;
    // the bravest first: a model that passes by itself, then the best chance on 2D6 with the Might and Will a Hero can add
    const nerve = m => courageAuto(m, 'horn') ? -99 : S(m).c - courageBonus(m, 'horn') - (isHero(m) ? will(m) + might(m) : 0);
    pool.sort((x, y) => nerve(x) - nerve(y));
    const t = pool.length < 2 || isAI(foe) ? pool[0] : G.models[+(await ask(`<h3>Horn of Gondor</h3><p>${esc(nm(b))} blows the Horn. Which of your models takes the Courage Test?</p><div class="btnrow col">${pool.map((m, i) => `<button ${i ? '' : 'class="seal"'} data-v="${m.id}">${esc(nm(m))} (Courage ${S(m).c}+)</button>`).join('')}</div>`, foe)).v] || pool[0];
    log(`${nm(b)} blows the Horn of Gondor.`, side);
    const groups = [], ok = await courage(t, 'horn', groups); tray('Horn of Gondor', groups);
    delete G.passed[t.id + 'horn'];   // every blast of the Horn is a new test
    if (!ok) { log(`${nm(t)} falters: ${nm(b)} wins the Combat without a Duel Roll.`, side); return side; }
  }
  return null;
}
/* Dwarven Fury (young Dwalin): at the start of each of his Combats a D6. 5+: he re-rolls failed To Wound rolls in it (woundRoll); 1: his Fight is D3 lower in it (S) */
async function dwarvenFury(m) {
  if (!m.alive || !flag(m, 'dwarvenFury') || m.fx.transfix || m.paralysed) return;
  await rollGate(null, m.side, 'Dwarven Fury', { text: `${nm(m)}: 5+ re-rolls failed To Wound rolls, 1 lowers his Fight by a D3`, need: 5 });
  const r = d6(); m.st.fury = r >= 5 ? 1 : 0; m.st.furyLow = r === 1 ? d3() : 0;
  log(`Dwarven Fury: ${nm(m)} rolls a ${r}. ${r >= 5 ? 'He re-rolls failed To Wound rolls in this Combat.' : r === 1 ? `His Fight is ${m.st.furyLow} lower in this Combat.` : 'Nothing happens.'}`, m.side);
}
function openCombat(f) {
  return new Promise(async done => {
    if (busy || f.done) return done();
    if (questionOpen()) { flash(ANSWER_FIRST); return done(); }
    const hcLeft = G.fights.filter(x => !x.done && x.hc && x.hc.length);
    if (hcLeft.length && !(f.hc && f.hc.length)) { flash(`Resolve the Heroic Combat fight${hcLeft.length > 1 ? 's' : ''} first (the red marker${hcLeft.length > 1 ? 's' : ''} with !).`); return done(); }
    if (!f.hunt && hcLeft.some(x => x.hunt)) { flash('Hunt the Ringbearer: that Heroic Combat is fought before every other.'); return done(); }
    if (!(f.hc && f.hc.length) && await demolitions()) { afterAction(); return done(); }   // the Combats have been paired anew: choose one of them
    // Heroic Strike (Rules Manual, Heroic Strike section): the D3 is rolled at the start of the first Combat the Hero is involved in this Fight Phase
    { const F = fightMembers(f); for (const m of F.good.concat(F.evil)) if (m.fx.hstrikeDue) { await rollGate(null, m.side, 'Heroic Strike', { text: `${nm(m)} adds a D3 to his Fight` }); const r = d3(); m.fx.hstrikeDue = 0; m.fx.hstrike = r; log(`${nm(m)}: Heroic Strike +${r} Fight.`, m.side); } }
    if (!f.good.some(i => G.models[i].alive) || !f.evil.some(i => G.models[i].alive)) { f.done = 1; log('This fight falls away: one side is gone.'); afterAction(); return done(); }
    busy = true;
    if (['good', 'evil'].some(s => !isAI(s))) focusFight(f);
    for (const i of f.good.concat(f.evil)) { const m = G.models[i]; if (hasBlades(m)) { m.st.blades = null; m.st.blades = moreBlades(m); if (m.st.blades) log(`${flag(m, 'bladeMistress') ? 'Blade Mistress' : 'Knife Fighter'}: ${nm(m)} has ${m.st.blades} more Attack${m.st.blades > 1 ? 's' : ''} in this Combat.`, m.side); } }
    for (const i of f.good.concat(f.evil)) { const m = G.models[i]; if (flag(m, 'bladelord') || flag(m, 'elvenkingFury')) m.st.outnum = outnumbered(m) ? 1 : 0; }   // Thranduil: as it stands when the Combat begins
    for (const i of f.good.concat(f.evil)) await dwarvenFury(G.models[i]);
    await lingeringCold(f);
    const failure = await priceOfFailure(f);
    const horn = await hornOfGondor(f);
    const ms = side => f[side].map(i => G.models[i]).filter(m => m.alive);
    const optsFor = side => {
      let h = '';
      for (const m of ms(side)) {
        const t = mType(m), glaive = glaiveFree(m, f);
        if (glaive) h += `<label title="Elven glaive: he is not Supported, so he chooses before the Duel Roll"><select name="gla${m.id}"><option value="duel">Elven glaive: +1 Attack in the Duel Roll</option><option value="strikes">Elven glaive: +1 Attack for Strikes</option>${t === 'hah' ? '<option value="2h">Sword in two hands: -1 Duel, +1 To Wound</option>' : ''}</select> ${esc(fnames[m.id])}</label>`;
        else if (t === 'hah') h += flag(m, 'burly') ? `<label title="Burly: no -1 on the Duel roll; +1 To Wound"><input type="checkbox" name="two${m.id}"${m.gear.grasper ? '' : ' checked'}> ${esc(fnames[m.id])}: two-handed (Burly${m.gear.grasper ? '; without Grasper & Keeper: 1 Attack less' : ''})</label>`
          : protectedYoung(m) ? `<label title="Protect the Young: no -1 on the Duel roll; +1 To Wound"><input type="checkbox" name="two${m.id}" checked> ${esc(fnames[m.id])}: two-handed (Protect the Young)</label>`
          : `<label title="-1 on the Duel roll, +1 To Wound"><input type="checkbox" name="two${m.id}"> ${esc(fnames[m.id])}: two-handed</label>`;
        if (t === 'gimli') h += `<label><select name="gim${m.id}"><option value="axes">Two axes: 3 Attacks</option><option value="2h">Two-handed axe: +1 To Wound</option></select></label>`;
        if (flag(m, 'reckless') && !m.fx.transfix) h += `<label title="Reckless Fighter: -1 Defence and +1 Strength until this Combat is resolved"><input type="checkbox" name="reck${m.id}"> ${esc(fnames[m.id])}: Reckless Fighter</label>`;
        if (axemenNear(m)) h += `<label title="If he wins the Duel: +1 Strength for his Strikes. If he loses it: his Defence is D3 lower in this Combat"><input type="checkbox" name="axe${m.id}"> ${esc(fnames[m.id])}: The King’s Axemen</label>`;
        if (flag(m, 'unhinged') && m.st.charged && !m.fx.transfix) h += `<label title="-1 on his Duel dice; if his side wins he re-rolls failed To Wound rolls"><input type="checkbox" name="unh${m.id}"> ${esc(fnames[m.id])}: Unhinged Charge</label>`;
        if (t === 'twin') h += `<label>${esc(fnames[m.id])} <select name="twin${m.id}"><option value="three">Twin blades: 3 Attacks</option><option value="hah">Hand-and-a-half: -1 Duel, +1 To Wound</option><option value="parry">Parry (counts as Shielding)</option></select></label>`;
      }
      if (ms(side).length && !ms(side).every(m => mType(m) === 'twin') && ms(side).every(m => (canShieldWith(m) || m.gear.lightShield || mType(m) === 'twin') && !isCav(m))) h += `<label><input type="checkbox" name="shield_${side}"> Shielding <small>(double dice, no Strikes)</small>${f.sup[side].length ? ' (your supporters then cannot help)' : ''}</label>`;
      return h;
    };
    const fnames = shortNames(['good', 'evil'].flatMap(s => ms(s).concat(f.sup[s].map(i => G.models[i]))));
    const sumSide = side => `<ul class="fighters">${ms(side).map(m => `<li><span class="who" data-mid="${m.id}">${esc(fnames[m.id])}</span> <small>F${S(m).f} A${S(m).a}${m.prone ? ' · prone' : ''}</small></li>`).join('')}${f.sup[side].map(i => `<li><span class="who" data-mid="${i}">${esc(fnames[i])}</span> <small>support</small></li>`).join('')}</ul>`;
    const vals = {};
    for (const side of ['good', 'evil']) if (isAI(side) && window.AI) Object.assign(vals, AI.combatOptions(side, ms(side), ms(other(side)), f));
    const showFor = ['good', 'evil'].filter(s => !isAI(s) && optsFor(s));
    if (showFor.length && NET) {
      for (const sd of showFor) {
        const r = await ask(`<h3>Fight – ${SIDE[sd].naam} chooses</h3><div class="cols"><div class="col good"><h4>Good</h4>${sumSide('good')}${sd === 'good' ? optsFor('good') : ''}</div><div class="vs">vs</div><div class="col evil"><h4>Evil</h4>${sumSide('evil')}${sd === 'evil' ? optsFor('evil') : ''}</div></div><div class="btnrow"><button class="seal" data-v="go">Roll dice</button></div>`, sd);
        Object.assign(vals, r.vals);
      }
    } else if (showFor.length) {
      const r = await ask(`<h3>Fight</h3><div class="cols"><div class="col good"><h4>Good</h4>${sumSide('good')}${showFor.includes('good') ? optsFor('good') : ''}</div><div class="vs">vs</div><div class="col evil"><h4>Evil</h4>${sumSide('evil')}${showFor.includes('evil') ? optsFor('evil') : ''}</div></div><div class="btnrow"><button class="seal" data-v="go">Roll dice</button></div>`);
      Object.assign(vals, r.vals);
    }
    // online a player without a choice to make still throws his own dice
    if (!horn && (NET || !showFor.length)) {
      const names = s => ms(s).concat(f.sup[s].map(i => G.models[i])).map(m => fnames[m.id]).join(', ');
      const text = `${names('good')} against ${names('evil')}`;
      if (!showFor.length) await rollGate(null, 'any', 'Duel roll', { text });
      else for (const s of ['good', 'evil'].filter(s => !showFor.includes(s))) await rollGate(null, s, 'Duel roll', { text });
    }
    const use2h = id => { const m = G.models[id], t = mType(m); return t === '2h' || m.gear.twoH || (t === 'hah' && (vals['two' + id] || (vals['gla' + id] === '2h' && glaiveFree(m, f)))) || (t === 'gimli' && vals['gim' + id] === '2h') || (t === 'twin' && vals['twin' + id] === 'hah'); };
    const glaiveOf = m => !glaiveFree(m, f) || use2h(m.id) ? '' : vals['gla' + m.id] === 'strikes' ? 'strikes' : 'duel';   // Elven glaive: the extra Attack goes to the Duel Roll or to the Strikes
    const twinOf = id => vals['twin' + id] || 'three';
    const shielding = { good: !!vals.shield_good, evil: !!vals.shield_evil };
    for (const side of ['good', 'evil']) { const tw = ms(side).filter(m => mType(m) === 'twin'); if (tw.length && tw.length === ms(side).length && tw.every(m => twinOf(m.id) === 'parry')) shielding[side] = true; }
    // Knife Mastery (Rangers of Mirkwood): an Elf who Shields has no Knife Fighter or Blade Mistress this turn; one who has used that bonus no longer Shields this turn
    for (const side of ['good', 'evil']) for (const m of ms(side)) if (flag(m, 'knifeShield')) { if (shielding[side]) { m.st.noKnives = 1; m.st.blades = 0; } else if (m.st.blades) m.st.knivesOut = 1; }
    const D = { f, dice: { good: [], evil: [] }, use2h: {}, shielding, notes: [], done, twin: {}, glaive: {}, cno: cannotGetOut(f), unh: {}, failure, auto: horn, stoic: f.good.concat(f.evil).filter(i => flag(G.models[i], 'stoic') && !G.models[i].fx.transfix && wouldBeTrapped(G.models[i], f)) };
    if (horn) D.notes.push('Horn of Gondor: no Duel Roll is made, Boromir wins the Combat.');
    const wall = barrierOf(f); if (wall && wall.safe) D.notes.push(`${nm(wall.d)} defends the ${wall.what}: ${nm(wall.a)} needs a 4+ for every Strike to get past it, and is the one who Backs Away.`);
    for (const side of ['good', 'evil']) for (const m of ms(side)) if (vals['reck' + m.id] && flag(m, 'reckless') && !m.fx.transfix) { m.st.reckless = 1; D.notes.push(`Reckless Fighter: ${nm(m)} drops his guard (-1 Defence, +1 Strength) for this Combat.`); log(`${nm(m)} fights recklessly (-1 Defence, +1 Strength).`, side); }
    for (const side of ['good', 'evil']) for (const m of ms(side)) if (vals['axe' + m.id] && axemenNear(m)) { m.st.axemen = 1; D.notes.push(`The King’s Axemen: ${nm(m)} has +1 Strength for his Strikes if he wins, and D3 less Defence if he loses.`); log(`The King’s Axemen: ${nm(m)} stakes his guard on this Combat.`, side); }
    for (const id of D.cno) D.notes.push(`“We cannot get out, they are coming.”: ${nm(G.models[id])} has +1 Fight against a foe with nowhere to go.`);
    for (const side of ['good', 'evil']) for (const m of ms(side)) if (vals['unh' + m.id] && flag(m, 'unhinged') && m.st.charged && !m.fx.transfix) { D.unh[m.id] = 1; D.notes.push(`Unhinged Charge: ${nm(m)} takes -1 on his Duel dice.`); log(`${nm(m)} declares an Unhinged Charge.`, side); }
    for (const side of ['good', 'evil']) for (const m of ms(side)) if (mType(m) === 'twin') D.twin[m.id] = twinOf(m.id);
    for (const side of ['good', 'evil']) {
      for (const m of ms(side)) {
        if (m.paralysed) continue;
        let a = S(m).a;
        if (mType(m) === 'gimli' && vals['gim' + m.id] !== '2h') a = 3;
        if (mType(m) === 'twin' && twinOf(m.id) === 'three') a = 3;
        if (!(wall && wall.safe) && cavExtra(m, ms(other(side)))) a++;   // no Extra Attack for a charge into a model defending a Barrier
        { const gl = glaiveOf(m); if (gl) { D.glaive[m.id] = gl; if (gl === 'duel') a++; else D.notes.push(`Elven glaive: ${nm(m)} keeps his extra Attack for the Strikes.`); } }
        if (chargeBonus(m)) a++;   // a Fell Beast rider gets both this and the Cavalry charge bonus
        if (ms(other(side)).some(t => touching(m, t) && chalFoe(m, t))) a++;
        if (shielding[side]) a *= 2;
        const twoH = use2h(m.id); a -= grasperOff(m, twoH) * (shielding[side] ? 2 : 1); D.use2h[m.id] = twoH; if (m.gear.flail) m.st.flail = twoH ? 1 : 0;
        const pen = twoH && !U(m).melee.masterForged && mType(m) !== 'gimli' && !freeTwoHanded(m) ? 1 : 0, bpen = (m.gear.banner && !flag(m, 'noBannerPen') ? 1 : 0) + (U(m).melee.unarmed ? 1 : 0) + (D.unh[m.id] ? 1 : 0) + sunInEyes(m, ms(other(side))) + bareIronShield(m, f);
        if (!horn) for (let i = 0; i < a; i++) { const nat = d6(); D.dice[side].push({ mid: m.id, nat, pen: pen + bpen, v: nat === 6 && pen && !U(m).melee.unarmed ? 6 : Math.max(1, nat - pen - bpen) }); }
        if (!horn && flag(m, 'sebastian')) { const nat = d6(); D.dice[side].push({ mid: m.id, nat, pen: 0, v: nat, seb: 1 }); D.notes.push(`Sebastian: ${nm(m).split(',')[0]} rolls one more dice, which Might cannot change.`); }
      }
      if (!horn) for (const id of f.sup[side]) { const m = G.models[id]; if (!m.alive || shielding[side]) continue; const nat = d6(), pen = (m.gear.banner ? 1 : 0) + sunInEyes(m, ms(other(side))); D.dice[side].push({ mid: m.id, nat, pen, v: Math.max(1, nat - pen), sup: 1 }); }
    }
    // "Now for wrath, now for ruin, and the red dawn" (Ride Out): Cavalry that Charged this turn re-roll any 1s of their Duel Roll
    for (const d of D.dice.good.concat(D.dice.evil)) {
      const m = G.models[d.mid]; if (d.nat !== 1 || armyOf(m) !== 'RO' || !isCav(m) || !m.st.charged || doomStop(d)) continue;
      const nat = d6(); d.nat = nat; d.v = nat === 6 && D.use2h[d.mid] ? 6 : Math.max(1, nat - d.pen);
      D.notes.push(`The red dawn: ${nm(m)} re-rolls a 1 → ${d.v}.`);
    }
    // The Stubbornness of Dwarves (Khazad-dûm): before any other re-roll, a side that rolled fewer dice re-rolls one, the lowest of a Khazad-dûm model
    for (const side of ['good', 'evil']) {
      if (horn || G.sides[side].key !== 'KD' || D.dice[other(side)].length <= D.dice[side].length) continue;
      const ld = leader(D); if (!ld || ld === side) continue;
      const pool = D.dice[side].filter(d => kwHas(G.models[d.mid], 'Khazad-dûm') && !doomStop(d)); if (!pool.length) continue;
      const low = pool.reduce((a, b) => a.v <= b.v ? a : b), old = low.v, nat = d6();
      low.nat = nat; low.v = nat === 6 && D.use2h[low.mid] ? 6 : Math.max(1, nat - low.pen); low.rr = 1;
      D.notes.push(`The Stubbornness of Dwarves: ${nm(G.models[low.mid])} re-rolls a ${old} → ${low.v}.`); log(`The Stubbornness of Dwarves: ${nm(G.models[low.mid])} re-rolls a Duel dice (${old} → ${low.v}).`, side);
    }
    // read-only test hook: the Duel Roll dice of this Combat, per side (not part of the game state)
    window.__duelDice = { good: D.dice.good.map(d => ({ mid: d.mid, v: d.v })), evil: D.dice.evil.map(d => ({ mid: d.mid, v: d.v })) };
    for (const side of ['good', 'evil']) {
      const r = ms(side).find(m => flag(m, 'swiftParry') && !m.fx.transfix), foe = other(side);
      if (!r || !D.dice[foe].length) continue;
      const hi = D.dice[foe].reduce((a, b) => a.v >= b.v ? a : b), myBest = Math.max(...D.dice[side].map(d => d.v), 0);
      if (hi.v < myBest || hi.v < 4 || hi.rr) continue;   // Rules Manual/TTA: Rúmil MAY force the re-roll; a re-roll of a 1-3 only risks a worse dice (average 3.5)
      const old = hi.v, nat = d6(); hi.nat = nat; hi.v = nat === 6 && D.use2h[hi.mid] ? 6 : Math.max(1, nat - hi.pen);
      D.notes.push(`Swift Parry: ${nm(r)} makes the enemy re-roll a ${old} → ${hi.v}.`); log(`Swift Parry: ${nm(r)} makes the enemy re-roll a ${old} (now ${hi.v}).`, side);
    }
    const used = { good: 0, evil: 0 };
    for (let k = 0; k < 2; k++) {
      const ld = leader(D), lose = ld === 'good' ? 'evil' : ld === 'evil' ? 'good' : null;
      if (!lose || used[lose]) break;
      const may = drumFor(f, lose) ? null : bannerFor(f, lose), pool = D.dice[lose].filter(d => (!may || may.has(d.mid)) && !d.rr);
      if (!(may || drumFor(f, lose)) || !pool.length) break;
      const low = pool.reduce((a, b) => a.v <= b.v ? a : b), old = low.v;
      if (doomStop(low)) { D.notes.push(`${nm(G.models[low.mid])}: Sense of impending doom: no re-roll of a 1.`); break; }
      const nat = d6();
      low.nat = nat; low.v = nat === 6 && D.use2h[low.mid] ? 6 : Math.max(1, nat - low.pen); used[lose] = 1;
      low.rr = 1;   // a dice is never re-rolled twice
      D.notes.push(`${SIDE[lose].naam} re-rolls with a banner: ${old} → ${low.v}.`);
    }
    for (const side of ['good', 'evil']) {
      const ld = leader(D); if (!ld || ld === side) continue;
      const h = ms(side).find(m => flag(m, 'lordWest') && !m.fx.transfix && D.dice[side].some(d => d.mid === m.id)); if (!h) continue;
      const low = D.dice[side].filter(d => d.mid === h.id).reduce((a, b) => a.v <= b.v ? a : b), old = low.v;
      if (doomStop(low)) { D.notes.push(`${nm(G.models[low.mid])}: Sense of impending doom: no re-roll of a 1.`); continue; }
      const nat = d6();
      low.nat = nat; low.v = nat === 6 && D.use2h[low.mid] ? 6 : Math.max(1, nat - low.pen);
      D.notes.push(`Lord of the West: ${nm(h)} re-rolls a ${old} → ${low.v}.`); log(`Lord of the West: ${nm(h)} re-rolls a Duel dice (${old} → ${low.v}).`, side);
    }
    // The Dragon's Hoard: with 2 or more gold a model may re-roll one of its Duel dice
    for (const side of ['good', 'evil']) for (const h of ms(side).filter(m => hoardGold(m) >= 2 && !m.fx.transfix)) {
      const ld = leader(D); if (!ld || ld === side) break;
      const own = D.dice[side].filter(d => d.mid === h.id); if (!own.length) continue;
      const low = own.reduce((a, b) => a.v <= b.v ? a : b), old = low.v;
      if (doomStop(low)) { D.notes.push(`${nm(G.models[low.mid])}: Sense of impending doom: no re-roll of a 1.`); continue; }
      const nat = d6();
      low.nat = nat; low.v = nat === 6 && D.use2h[low.mid] ? 6 : Math.max(1, nat - low.pen);
      D.notes.push(`The Dragon’s Hoard: ${nm(h)} re-rolls a ${old} → ${low.v}.`); log(`The Dragon’s Hoard: ${nm(h)} re-rolls a Duel dice (${old} → ${low.v}).`, side);
    }
    // Ruthless Commander (Delgamar, Corsair Fleets): once per Combat, a Corsair Warrior within 3″ of him may re-roll one Duel dice, after the
    // other re-rolls. If the Corsairs then lose the Duel, that Warrior suffers a Strength 2 hit (resolveDuel). The lowest of its dice is re-rolled.
    for (const side of ['good', 'evil']) {
      const ld = leader(D); if (!ld || ld === side || D.ruthless) continue;
      const dg = alive(side).find(m => flag(m, 'ruthless') && !m.fx.transfix && !m.prone); if (!dg) continue;   // Delgamar need not be in the fight
      const cands = ms(side).filter(m => !isHero(m) && kwHas(m, 'Corsair') && edge(dg, m) <= 3 && D.dice[side].some(d => d.mid === m.id));
      if (!cands.length) continue;
      const cor = cands[0], low = D.dice[side].filter(d => d.mid === cor.id).reduce((a, b) => a.v <= b.v ? a : b), old = low.v;
      if (doomStop(low)) { D.notes.push(`${nm(cor)}: Sense of impending doom: no re-roll of a 1.`); continue; }
      const nat = d6();
      low.nat = nat; low.v = nat === 6 && D.use2h[low.mid] ? 6 : Math.max(1, nat - low.pen);
      D.ruthless = { side, mid: cor.id, by: dg.id };
      D.notes.push(`Ruthless Commander: ${nm(cor)} re-rolls a ${old} → ${low.v}.`); log(`Ruthless Commander: ${nm(cor)} re-rolls a Duel dice (${old} → ${low.v}).`, side);
    }
    // She is always hungry: having fed this turn, Shelob may re-roll one of her Duel dice
    for (const side of ['good', 'evil']) for (const h of ms(side).filter(m => m.fx.hungry && !m.fx.transfix)) {
      const ld = leader(D); if (!ld || ld === side) break;
      const own = D.dice[side].filter(d => d.mid === h.id && !d.rr); if (!own.length) continue;
      const low = own.reduce((a, b) => a.v <= b.v ? a : b), old = low.v;
      if (doomStop(low)) { D.notes.push(`${nm(G.models[low.mid])}: Sense of impending doom: no re-roll of a 1.`); continue; }
      const nat = d6();
      low.nat = nat; low.v = Math.max(1, nat - low.pen); low.rr = 1;
      D.notes.push(`She is always hungry: ${nm(h)} re-rolls a ${old} → ${low.v}.`); log(`She is always hungry: ${nm(h)} re-rolls a Duel dice (${old} → ${low.v}).`, side);
    }
    // The Usurper King (Wulf): Engaged with an enemy Hero he may re-roll one of his Duel dice
    for (const side of ['good', 'evil']) for (const k of ms(side).filter(m => flag(m, 'usurperKing') && !m.fx.transfix && ms(other(side)).some(isHero))) {
      const ld = leader(D); if (horn || !ld || ld === side) break;
      const own = D.dice[side].filter(d => d.mid === k.id && !d.rr && !doomStop(d)); if (!own.length) continue;
      const low = own.reduce((a, b) => a.v <= b.v ? a : b), old = low.v, nat = d6();
      low.nat = nat; low.v = nat === 6 && D.use2h[low.mid] ? 6 : Math.max(1, nat - low.pen); low.rr = 1;
      D.notes.push(`The Usurper King: ${nm(k)} re-rolls a ${old} → ${low.v}.`); log(`The Usurper King: ${nm(k)} re-rolls a Duel dice (${old} → ${low.v}).`, side);
    }
    // Rivals for Power (Cirith Ungol): the one of Gorbag and Shagrat with fewer kills re-rolls a single one of his Duel dice (the lowest that was not re-rolled yet)
    for (const side of ['good', 'evil']) for (const k of ms(side).filter(m => rivalBehind(m))) {
      const ld = leader(D); if (horn || !ld || ld === side) break;
      const own = D.dice[side].filter(d => d.mid === k.id && !d.rr && !doomStop(d)); if (!own.length) continue;
      const low = own.reduce((a, b) => a.v <= b.v ? a : b), old = low.v, nat = d6();
      low.nat = nat; low.v = Math.max(1, nat - low.pen); low.rr = 1;
      D.notes.push(`Rivals for Power: ${nm(k)} re-rolls a ${old} → ${low.v}.`); log(`Rivals for Power: ${nm(k)} re-rolls a Duel dice (${old} → ${low.v}).`, side);
    }
    await galadrielsLocks(D, ms);
    await failureRerolls(D);
    await companyRerolls(D, ms);
    // The Bladelord's Skill (Knight of the White Tower): Engaged with an enemy Hero, he re-rolls a single Duel dice (the lowest of his own)
    for (const side of ['good', 'evil']) for (const k of ms(side).filter(m => m.alive && flag(m, 'bladelord'))) {
      if (!alive(other(side)).some(o => isHero(o) && touching(k, o))) continue;
      const own = D.dice[side].filter(d => d.mid === k.id); if (!own.length) continue;
      const low = own.reduce((a, b) => a.v <= b.v ? a : b), old = low.v, nat = d6();
      low.nat = nat; low.v = Math.max(1, nat - low.pen);
      D.notes.push(`The Bladelord’s Skill: ${nm(k)} re-rolls a ${old} → ${low.v}.`); log(`The Bladelord’s Skill: ${nm(k)} re-rolls a Duel dice (${old} → ${low.v}).`, side);
    }
    // Stoic Fighter (Brand): Trapped if he lost, he re-rolls a single one of his Duel dice (the lowest that was not re-rolled yet)
    for (const side of ['good', 'evil']) for (const k of ms(side).filter(m => D.stoic.includes(m.id))) {
      const ld = leader(D); if (horn || !ld || ld === side) break;
      const own = D.dice[side].filter(d => d.mid === k.id && !d.rr && !doomStop(d)); if (!own.length) continue;
      const low = own.reduce((a, b) => a.v <= b.v ? a : b), old = low.v, nat = d6();
      low.nat = nat; low.v = Math.max(1, nat - low.pen); low.rr = 1;
      D.notes.push(`Stoic Fighter: ${nm(k)} re-rolls a ${old} → ${low.v}.`); log(`Stoic Fighter: ${nm(k)} re-rolls a Duel dice (${old} → ${low.v}).`, side);
    }
    // Durin's Axe: he re-rolls a single one of his Duel dice (the lowest that was not re-rolled yet)
    for (const side of ['good', 'evil']) for (const k of ms(side).filter(m => m.alive && flag(m, 'durinsAxe') && !m.fx.transfix)) {
      const ld = leader(D); if (horn || !ld || ld === side) break;
      const own = D.dice[side].filter(d => d.mid === k.id && !d.rr && !doomStop(d)); if (!own.length) continue;
      const low = own.reduce((a, b) => a.v <= b.v ? a : b), old = low.v, nat = d6();
      low.nat = nat; low.v = nat === 6 ? 6 : Math.max(1, nat - low.pen); low.rr = 1;
      D.notes.push(`Durin’s Axe: ${nm(k)} re-rolls a ${old} → ${low.v}.`); log(`Durin’s Axe: ${nm(k)} re-rolls a Duel dice (${old} → ${low.v}).`, side);
    }
    G.duel = D;
    aiDuelMight();
    if (!horn && ['good', 'evil'].some(s => !isAI(s))) renderDuel();
    else await resolveDuel();
  });
}
/* Iron Shield (Khazad-dûm): -1 on the Duel Roll of its bearer, unless a model with a Foe Spear Supports him */
const bareIronShield = (m, f) => flag(m, 'ironShield') && !f.sup[m.side].some(i => G.models[i].alive && flag(G.models[i], 'foeSpear') && supportsHim(f, i, m)) ? 1 : 0;
const supportsHim = (f, i, m) => f.supOf && f.supOf[i] != null ? f.supOf[i] === m.id : touching(G.models[i], m);
/* a Foe Spear behind an Iron Shield: +1 To Wound against Monsters */
const foeSpearMod = (s, t, f) => flag(s, 'foeSpear') && isMonster(t) && f[s.side].some(i => G.models[i].alive && flag(G.models[i], 'ironShield') && supportsHim(f, s.id, G.models[i])) ? 1 : 0;
/* The Price of Failure (Yazneg): within 3" of Azog he may declare it before the Duel Roll. He re-rolls any number of his Duel dice, but if he then loses he suffers a Wound (resolveDuel).
   The NPC does so when his side has no more Attacks than the enemy and he can lose a Wound. */
async function priceOfFailure(f) {
  for (const i of f.good.concat(f.evil)) {
    const m = G.models[i]; if (!m.alive || !flag(m, 'priceFailure') || m.fx.transfix || !alive(m.side).some(o => o.uid === 'azog' && !hiddenM(o) && edge(o, m) <= 3 + 1e-6)) continue;
    const sum = s => f[s].concat(f.sup[s]).reduce((n, k) => n + (f.sup[s].includes(k) ? 1 : S(G.models[k]).a), 0);
    const yes = isAI(m.side) ? m.w > 1 || sum(m.side) <= sum(other(m.side)) && m.F > 0
      : (await ask(`<h3>The Price of Failure</h3><p>${esc(nm(m))} fights under the eyes of Azog. He may re-roll any of his dice in this Duel, but if he then loses it he suffers a Wound.</p><div class="btnrow"><button class="seal" data-v="y">Use it</button><button data-v="n">No</button></div>`, m.side)).v === 'y';
    if (yes) { log(`The Price of Failure: ${nm(m)} may re-roll his Duel dice.`, m.side); return i; }
  }
  return null;
}
async function failureRerolls(D) {
  const m = D.failure != null && !D.auto ? G.models[D.failure] : null; if (!m) return;
  const own = D.dice[m.side].filter(d => d.mid === m.id && !d.rr && !doomStop(d)); if (!own.length) return;
  let pick;
  if (isAI(m.side)) pick = leader(D) === m.side ? [] : own.filter(d => d.v < Math.max(4, best(D, other(m.side))));
  else {
    const r = await ask(`<h3>The Price of Failure</h3><p>Best dice: ${esc(SIDE[m.side].naam)} <b>${best(D, m.side)}</b>, the enemy <b>${best(D, other(m.side))}</b>. Which dice of ${esc(nm(m))} do you re-roll?</p>${own.map((d, k) => `<label><input type="checkbox" name="pf${k}"> ${d.v}</label>`).join(' ')}<div class="btnrow"><button class="seal" data-v="go">Go on</button></div>`, m.side);
    pick = own.filter((d, k) => r.vals && r.vals['pf' + k]);
  }
  for (const d of pick) { const old = d.v, nat = d6(); d.nat = nat; d.v = nat === 6 && D.use2h[m.id] ? 6 : Math.max(1, nat - d.pen); d.rr = 1; D.notes.push(`The Price of Failure: ${nm(m)} re-rolls a ${old} → ${d.v}.`); }
}
/* Galadriel's locks (Breaking of the Fellowship): three times per game Gimli may re-roll one of his Duel dice. The player is asked, the NPC does it while it loses. */
async function galadrielsLocks(D, ms) {
  for (const side of ['good', 'evil']) for (const h of ms(side).filter(m => m.locks > 0 && !m.fx.transfix)) while (h.locks > 0) {
    if (leader(D) === side) break;
    const own = D.dice[side].filter(d => d.mid === h.id && !d.rr && !doomStop(d)); if (!own.length) break;
    const low = own.reduce((a, b) => a.v <= b.v ? a : b), old = low.v, foe = best(D, other(side)); if (old >= 6) break;
    if (!isAI(side)) {
      const r = await ask(`<h3>Galadriel’s locks</h3><p>${esc(SIDE[side].naam)}’s best dice is <b>${best(D, side)}</b> against <b>${foe}</b>. Shall ${esc(nm(h).split(',')[0])} re-roll his ${old}? He may do so ${h.locks} more time${h.locks > 1 ? 's' : ''} this game.</p>
        <div class="btnrow"><button class="seal" data-v="y">Re-roll the ${old}</button><button data-v="n">Keep it</button></div>`, side);
      if (r.v !== 'y') break;
    }
    const nat = d6(); h.locks--; low.rr = 1; low.nat = nat; low.v = nat === 6 && D.use2h[h.id] ? 6 : Math.max(1, nat - low.pen);
    D.notes.push(`Galadriel’s locks: ${nm(h)} re-rolls a ${old} → ${low.v} (${h.locks} left).`); log(`Galadriel’s locks: ${nm(h)} re-rolls a Duel dice (${old} → ${low.v}; ${h.locks} left).`, side);
  }
}
function aiDuelMight() {
  const D = G.duel; if (!window.AI || D.auto) return;
  for (let k = 0; k < 8; k++) {
    const ld = leader(D), lose = ld ? other(ld) : null;
    if (!lose || !isAI(lose)) break;
    if (!AI.duelMight(lose, D)) break;
    D.notes.push(`The NPC answers with Might for ${SIDE[lose].naam}.`);
  }
}
function best(D, side) { return D.dice[side].length ? Math.max(...D.dice[side].map(d => d.v)) : 0; }
/* Favour of the War Chief (Dunlending Huscarl): +1 Fight while he Supports a Combat within 3" of a friendly Dunland Hero */
const warChiefFavour = m => flag(m, 'warChiefFavour') && alive(m.side).some(h => isHero(h) && kwHas(h, 'Dunland') && edge(h, m) <= 3) ? 1 : 0;
function topF(D, side) {
  const ids = D.f[side].concat(D.f.sup[side]), foes = D.f[other(side)].map(i => G.models[i]).filter(m => m.alive);
  // Invisible: alone in the fight he halves the Fight of the enemies fighting him; with Slip Away (Bilbo) even when friends are there
  const ghost = foes.find(g => g.ringOn && (flag(g, 'slipAway') || (foes.length === 1 && !D.f.sup[other(side)].length)));
  const fv = m => S(m).f + (D.cno && D.cno.has(m.id) ? 1 : 0) + (D.f.sup[side].includes(m.id) ? warChiefFavour(m) : 0);
  const bats = foes.filter(b => flag(b, 'blindingSwarm')), halved = m => bats.some(b => touching(m, b));   // Blinding Swarm (Bat Swarm): the enemies Engaged with it, not those who only Support
  return Math.max(0, ...ids.map(i => G.models[i]).filter(m => m.alive && !m.paralysed).map(m => halved(m) || ghost && touching(m, ghost) && !seesRing(m) ? Math.ceil(fv(m) / 2) : fv(m)));
}
function leader(D) { if (D.auto) return D.auto; const g = best(D, 'good'), e = best(D, 'evil'); if (g !== e) return g > e ? 'good' : 'evil'; const fg = topF(D, 'good'), fe = topF(D, 'evil'); if (fg !== fe) return fg > fe ? 'good' : 'evil'; return null; }
function renderDuel(result) {
  const D = G.duel, f = D.f;
  animDice = !D.shown; D.shown = 1;
  const all = ['good', 'evil'].flatMap(s => f[s].concat(f.sup[s]).map(i => G.models[i])), names = shortNames(all);
  const lead = leader(D), g = best(D, 'good'), e = best(D, 'evil');
  const col = side => {
    const list = f[side].map(i => G.models[i]).concat(f.sup[side].map(i => G.models[i])), mx = best(D, side);
    const heroes = !isAI(side) ? list.filter(m => m.alive && isHero(m) && might(m) > 0) : [];
    return `<div class="col ${side}"><h4>${SIDE[side].naam}${D.shielding[side] ? ' <small>shielding</small>' : ''}${D.dice[side].length ? `<b class="score ${lead === side ? 'won' : ''}" title="Highest dice">${mx}</b>` : ''}</h4>
      <div class="big">${D.dice[side].map(d => dieAdd(d.v, side, d.v === mx, d.might ? raised(d.v - d.might, d.v).add[0] : null)).join('')}</div>
      <ul class="fighters">${list.map(m => `<li${m.alive ? '' : ' class="dead"'}><span class="who" data-mid="${m.id}">${esc(names[m.id])}</span>${f.sup[side].includes(m.id) ? ' <small>support</small>' : ''}</li>`).join('')}</ul>
      ${result ? '' : heroes.map(m => { const own = D.dice[side].filter(d => d.mid === m.id && !d.seb), top = own.length ? Math.max(...own.map(d => d.v)) : 6;
        return `<button data-might="${m.id}" ${top >= 6 ? 'disabled' : ''} title="${esc(nm(m))}: ${esc(mightTxt(m))}">+1 Might${heroes.length > 1 ? ' · ' + esc(names[m.id]) : ''} <small>(${might(m)} left)</small></button>`; }).join('')}</div>`;
  };
  askOwner = 'any';
  const state = lead ? `<b class="${lead}">${SIDE[lead].naam} leads</b> ${g} – ${e}${g === e ? ' (higher Fight)' : ''}` : `Tie ${g} – ${e}: a roll decides`;
  $('box').innerHTML = `<h3>Duel</h3>
    <div class="cols duel${result ? ' settled' : ''}${animDice && !reduce && !FAST ? ' rolling' : ''}">${col('good')}<div class="vs">vs</div>${col('evil')}</div>
    ${D.notes.length ? `<ul class="dnotes">${D.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    ${result ? `<div class="res">${result}</div><button id="duelClose" class="seal">Continue</button>`
      : `<p class="state">${state}</p>${['good', 'evil'].some(s => !isAI(s) && s !== lead && f[s].concat(f.sup[s]).some(i => G.models[i].alive && isHero(G.models[i]) && might(G.models[i]) > 0)) ? '<p class="sub">The losing side may still add Might.</p>' : ''}<button id="duelGo" class="seal">Resolve the Duel</button>`}`;
  const wasAnim = animDice; animDice = true;
  $('modal').hidden = false; applyOwner(); ($('duelClose') || $('duelGo')).focus({ preventScroll: true }); $('box').scrollTop = 0;
  if ((wasAnim || result) && !reduce && !FAST) { const go = $('duelGo') || $('duelClose'); go.disabled = true; setTimeout(() => { go.disabled = false; go.focus({ preventScroll: true }); }, 1100); }
}
$('box').addEventListener('mouseover', e => { const w = e.target.closest('.who'); const id = w ? +w.dataset.mid : null; if (id !== hov) { hov = id; updateRings(); } });
$('box').addEventListener('mouseleave', () => { if (hov != null) { hov = null; updateRings(); } });
$('box').addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t || !G || !G.duel) return;
  if (t.dataset.might != null) {
    const m = G.models[+t.dataset.might], own = G.duel.dice[m.side].filter(d => d.mid === m.id && !d.seb);
    if (!own.length || might(m) < 1) return;
    const top = own.reduce((a, b) => a.v >= b.v ? a : b); if (top.v >= 6) return;
    top.v++; top.might = (top.might || 0) + 1; spendMight(m, 1); log(`${nm(m)} spends Might in the Duel.`, m.side); renderDuel();
  } else if (t.id === 'duelGo') {
    const before = G.duel.notes.length; aiDuelMight();
    if (G.duel.notes.length > before) return renderDuel();
    await resolveDuel();
  } else if (t.id === 'duelClose') closeDuel();
});
/* Monstrous Rampage: the Mûmak Tramples again; whoever stops it is a new Combat, and the other winners make their Heroic Combat move */
async function rampageTrample(b, hc) {
  await doTrample(b, 0, 0, { rampage: true, quiet: true });
  const left = (hc || []).filter(id => G.models[id].alive);
  if (left.length) startHcMove(left); else await endHcMove();
}
function closeDuel() {
  unfocusFight();
  $('modal').hidden = true; const D = G.duel, hc = D.hcWin; G.duel = null; busy = false;
  if (D.rampage != null && G.models[D.rampage].alive) { rampageTrample(G.models[D.rampage], hc).then(() => { afterAction(); D.done && D.done(); }); return; }
  if (hc) { startHcMove(hc); if (D.hcJoin) G.hcMove.join = D.hcJoin; }
  else if (D.barge && G.models[D.barge.id].alive) startHcMove([D.barge.id], D.barge.mv, 'Barge');
  afterAction(); D.done && D.done();
}
/* Sense of impending doom (Mouth of Sauron): enemy models within 6″ cannot re-roll a 1 as part of a Duel Roll */
const doomOn = m => alive(other(m.side)).some(e => flag(e, 'impendingDoom') && edge(e, m) <= 6);
const doomStop = d => d.v === 1 && doomOn(G.models[d.mid]);
/* Ancient Enemies (X): natural 1s To Wound in Strikes against them are re-rolled */
const ancientFoe = (w, t) => [].concat(flag(w, 'ancientEnemies') || []).some(k => kwHas(t, k));
async function resolveDuel() {
  const D = G.duel, f = D.f, groups = [];
  const ms = side => f[side].map(i => G.models[i]).filter(m => m.alive);
  let win = leader(D), why = '';
  const g = best(D, 'good'), e = best(D, 'evil');
  // Herugrim (Théoden): a tie at his own Fight Value is won without a roll, unless both sides can do so
  const herugrim = s => ms(s).some(m => U(m).melee.herugrim && !m.paralysed && S(m).f === topF(D, s)), her = !win && herugrim('good') !== herugrim('evil');
  if (D.auto) why = 'the Horn of Gondor';
  else if (g !== e) why = `highest dice ${Math.max(g, e)}`;
  else if (her) { win = herugrim('good') ? 'good' : 'evil'; why = 'tie at his own Fight Value: Herugrim'; }
  else if (win) why = `tie, higher Fight (${Math.max(topF(D, 'good'), topF(D, 'evil'))})`;
  else {
    // Bone-breaker (Razgush): an enemy Elf engaged with him, or supporting a model engaged with him, gets no Elven bonus in a drawn roll-off
    const bbFoes = s => ms(other(s)).filter(b => U(b).melee.boneBreaker);
    const engBone = m => { const bs = bbFoes(m.side); if (!bs.length) return false; if (bs.some(b => touching(m, b))) return true; const k = f.supOf && f.supOf[m.id]; return k != null && bs.some(b => touching(G.models[k], b)); };
    const elf = s => ms(s).some(m => elvenArms(m, D.use2h[m.id]) && !D.shielding[s] && !engBone(m));
    const eg = elf('good'), ee = elf('evil');
    await rollGate(null, 'any', 'The Duel is a draw', { text: eg !== ee ? `Equal dice and Fight: ${SIDE[eg ? 'good' : 'evil'].naam} has the Elven weapon and wins on ${eg ? 'a 3+' : 'a 1-4'}` : 'Equal dice and Fight: Evil wins on 1-3, Good on 4+', shared: 1 });
    const r = d6();
    if (eg && !ee) { win = r >= 3 ? 'good' : 'evil'; why = `tie, Elven weapon: rolled ${r}`; }
    else if (ee && !eg) { win = r <= 4 ? 'evil' : 'good'; why = `tie, Elven weapon: rolled ${r}`; }
    else { win = r >= 4 ? 'good' : 'evil'; why = `tie, roll-off ${r}`; }
  }
  const lose = other(win), winners = ms(win), losers = ms(lose);
  f.lost = lose;
  // The King's Axemen (Dwalin): he lost the Duel, so his Defence is D3 lower until the end of the Combat
  for (const m of losers) if (m.st.axemen) {
    m.st.axemen = 0; await rollGate(null, lose, 'The King’s Axemen', { text: `${nm(m)} lost the Duel: his Defence is D3 lower in this Combat` });
    m.st.axeLow = d3(); D.notes.push(`The King’s Axemen: the Defence of ${nm(m)} is ${m.st.axeLow} lower in this Combat.`); log(`The King’s Axemen: ${nm(m)} lost the Duel; his Defence is ${m.st.axeLow} lower in this Combat.`, lose);
  }
  if (D.failure != null && G.models[D.failure].side === lose && G.models[D.failure].alive) { const y = G.models[D.failure]; log(`The Price of Failure: ${nm(y)} has failed Azog and suffers a Wound.`, lose); groups.push({ label: `The Price of Failure: ${nm(y)}`, side: lose, dice: [], ok: false, res: 'a Wound' }); await wound(y, 'rider', null, groups); }
  // Ruthless Commander: a Corsair Warrior that re-rolled a Duel dice for Delgamar, on a side that lost the Duel, suffers a Strength 2 hit
  if (D.ruthless && D.ruthless.side === lose) { const cw = G.models[D.ruthless.mid]; if (cw && cw.alive) await woundRoll({ src: G.models[D.ruthless.by], str: 2, tgt: cw, noMight: 1, groups, label: `Ruthless Commander: ${nm(cw)} suffers a Strength 2 hit` }); }
  const B = barrierOf(f), held = !!(B && B.safe);   // a defended position
  const contacts = new Map(winners.map(w => [w.id, losers.filter(l => touching(w, l))]));
  const trapped = new Set(), notes = [];
  { const add = trapped.add.bind(trapped); trapped.add = id => isSwarm(G.models[id]) || (trollHas(G.models[id], 'cunning') && !G.models[id].prone) ? trapped : add(id); }   // a Swarm can never be Trapped, nor a standing Troll with Troll Cunning
  // Brutal Power Attacks are chosen before anyone Backs Away (Rules Manual p.91)
  const bpa = {}; let ender = null;
  for (const w of winners) {
    if (ender || !isMonster(w) || flag(w, 'warBeast') || w.prone || w.fx.transfix || D.shielding[win] || w.st.knocked || w.st.bpa) continue;
    if (losers.some(l => l.alive && flag(l, 'gondolin') && touching(w, l))) { notes.push(`Armour of Gondolin: ${nm(w)} cannot use a Brutal Power Attack.`); continue; }
    const inHc = held || !!(f.hc && f.hc.includes(w.id)), hurlable = losers.filter(l => S(l).s < S(w).s && !flag(l, 'immovable'));
    const tg0 = losers.filter(l => touching(w, l)), rendable = (tg0.length ? tg0 : losers).filter(l => !l.gear.mithril), mawable = flag(w, 'maw') ? losers.filter(l => !isCav(l) && U(l).base === 25) : [];
    const crushable = tg0.length ? tg0 : losers;
    const opts = (rendable.length ? ['rend'] : []).concat(flag(w, 'crushing') ? ['crush'] : []).concat(inHc ? [] : ['barge']).concat(!inHc && hurlable.length ? ['hurl'] : []).concat(mawable.length ? ['maw'] : []).concat(flag(w, 'momentum') && tg0.length ? ['momentum'] : []).concat(flag(w, 'webBpa') ? ['web'] : []).concat(flag(w, 'roast') && roastFire(w) ? ['roast'] : []).concat(flag(w, 'squash') && tg0.length ? ['squash'] : []);
    if (!opts.length) continue;
    const ch = isAI(w.side) ? (window.AI && AI.bpa ? AI.bpa(w, rendable, opts, hurlable, f.sup[lose].map(i => G.models[i]).filter(m => m.alive), mawable, losers) : null) : await askBpa(w, rendable, opts, hurlable, mawable, crushable, losers, losers.concat(f.sup[lose].map(i => G.models[i])).filter(l => !flag(l, 'immovable') && !l.engine));
    if (!ch) continue;
    if (ch.k === 'squash') ch.foes = tg0;   // those he is Engaged with now, before they Back Away
    w.st.bpa = 1; bpa[w.id] = ch;
    if (ch.k === 'barge' || ch.k === 'hurl') ender = w;
  }
  const hurled = ender && bpa[ender.id].k === 'hurl' ? bpa[ender.id].t : null;
  if (ender && bpa[ender.id].k === 'barge') await doBarge(ender, losers.concat(f.sup[lose].map(i => G.models[i]).filter(m => m.alive)), notes);
  // Adaptive Fighter (Gorbag): he backs one enemy away in the direction he chooses, before the others
  let adapted = null;
  const gorb = !ender && !held && winners.find(w => flag(w, 'adaptive') && w.alive && !w.prone && !w.fx.transfix && !w.st.knocked);
  if (gorb) {
    const cand = losers.filter(l => l.alive && !l.prone && !flag(l, 'immovable') && l !== hurled);
    const pickL = cand.slice().sort((a, b) => (isHero(b) - isHero(a)) || (S(b).f - S(a).f))[0];
    if (pickL) { adapted = pickL; const sp = adaptiveSpot(pickL, gorb);
      if (sp) { doBackAway(pickL, sp, notes); notes.push(`Adaptive Fighter: ${nm(gorb)} drives ${nm(pickL)} back where he chooses.`); log(`Adaptive Fighter: ${nm(gorb)} drives ${nm(pickL)} back.`, win); }
      else { trapped.add(pickL.id); notes.push(`Adaptive Fighter: ${nm(pickL)} has nowhere to go and is Trapped.`); } }
  }
  // the losing player Backs Away each model in turn; one that is boxed in by a fellow loser tries again once that one has moved
  let pending = [];
  const falls = [];   // losers with nowhere to Back Away but over a drop: they fall after the Strikes
  if (held) for (const l of losers) if (l.prone) { trapped.add(l.id); notes.push(`${nm(l)} is Prone and counts as Trapped.`); }
  for (const l of (held || ender && !hurled ? [] : losers.filter(l => l !== hurled && l !== adapted))) {
    // two Immovable models (War Beasts, Smaug…): the smaller one Backs Away; same size, a D6: 1-3 Evil's, 4+ Good's
    const big = flag(l, 'immovable') && winners.find(w => flag(w, 'immovable') && touching(w, l));
    if (big) {
      let mover = footBase(l) < footBase(big) ? l : footBase(big) < footBase(l) ? big : null;
      if (!mover) { await rollGate(null, 'any', 'Who Backs Away?', { text: '1-3 Evil, 4+ Good', shared: 1 }); const r = d6(); mover = (r <= 3 ? 'evil' : 'good') === l.side ? l : big; groups.push({ label: 'Immovable Objects of one size: who Backs Away? (1-3 Evil, 4+ Good)', side: 'n', dice: [r], ok: true, res: nm(mover) }); }
      const sp = backAwaySpot(mover, mover === l ? winners : [l], { noMakeWay: true }) || backAwaySpot(mover, mover === l ? winners : [l]);
      if (sp) doBackAway(mover, sp, notes); notes.push(`${nm(l)} and ${nm(big)} are both Immovable: ${nm(mover)} Backs Away.`);
      continue;
    }
    if (flag(l, 'immovable')) {
      // Immovable Object: he never Backs Away and is never Trapped; those fighting him Back Away instead
      notes.push(`${nm(l)} is an Immovable Object: he does not Back Away, and his opponents step back instead.`);
      for (const w of winners.filter(w => touching(w, l) && !w.prone)) { const sp = backAwaySpot(w, [l]); if (sp) doBackAway(w, sp, notes); }
      continue;
    }
    // Resolute Fighter (Ingold, Minas Tirith): a loser near Ingold does not Back Away; his opponent Backs Away instead
    if (!held && !ender && resoluteFighter(l)) {
      const wouldTrap = !backAwaySpot(l, winners);
      notes.push(`Resolute Fighter: ${nm(l)} does not Back Away; the enemy Backs Away instead.`);
      for (const w of winners.filter(w => touching(w, l) && !w.prone)) { const sp = backAwaySpot(w, [l]); if (sp) doBackAway(w, sp, notes); }
      if ((wouldTrap || flag(l, 'immobile')) && !isSwarm(l)) { trapped.add(l.id); notes.push(`${nm(l)} would be Trapped: double Strikes.`); }
      continue;
    }
    if (flag(l, 'immobile')) { trapped.add(l.id); notes.push(`${nm(l)} is Immobile and always Trapped: double Strikes.`); continue; }
    if (l.prone) { trapped.add(l.id); notes.push(`${nm(l)} is Prone and counts as Trapped.`); continue; }
    pending.push(l);
  }
  for (let moved = true; pending.length && moved;) {
    moved = false;
    for (const l of pending.slice()) {
      const sp = await pickBackAway(l, winners, { noMakeWay: true });
      if (sp) { doBackAway(l, sp, notes); pending.splice(pending.indexOf(l), 1); moved = true; }
    }
  }
  for (const l of pending) {
    const sp = await pickBackAway(l, winners);
    if (sp) doBackAway(l, sp, notes);
    else if (flag(l, 'agility')) notes.push(`${nm(l)} cannot Back Away, but ${trollHas(l, 'cunning') ? 'Troll Cunning' : 'Preternatural Agility'}: he never counts as Trapped.`);
    else if (isSwarm(l)) notes.push(`${nm(l)} cannot Back Away, but a Swarm is never Trapped.`);
    else if (dropSpot(l, winners)) { falls.push({ l, sp: dropSpot(l, winners) }); notes.push(`${nm(l)} has nowhere to Back Away but over the edge: he will fall once the Strikes are made.`); }
    else { trapped.add(l.id); notes.push(`${nm(l)} cannot Back Away and is Trapped: double Strikes.`); log(`${nm(l)} cannot Back Away and is Trapped.`, l.side); }
  }
  G.ver++;
  if (ender) {
    for (const w of winners) if (bpa[w.id] && w !== ender) await doBpaStrike(w, bpa[w.id], groups, notes);
    if (hurled) await doHurl(ender, hurled, lose, notes, groups);
    else { const n = d3() + 3; D.hcWin = null; D.barge = { id: ender.id, mv: n }; notes.push(`${nm(ender)} Barges: the enemy is thrown back 3″, and ${nm(ender)} may now move ${n}″ (D3+3) and even charge again.`); }
    await finalBlows(f, groups, notes);
    f.done = 1;
    log(`${SIDE[win].naam} wins the Duel (${why}).`, win);
    tray('Duel', groups);
    return finishDuel(win, why, notes, groups);
  }
  // a Cavalry model that is knocked Prone is Knocked Flying: its rider takes a Strength 3 hit (see below)
  const mounted = losers.filter(l => l.alive && isCav(l) && !l.prone).map(l => l.id);
  // no Knock to the Ground against a model defending a Barrier (Cavalry Charge, Rules Manual)
  const cav = !held && winners.find(m => cavCharging(m, losers) || feralCharging(m, losers));
  if (cav) for (const l of losers) if (!isMonster(l) && S(l).s < 6 && !l.prone && kwHas(l, 'Infantry') && !flag(l, 'immovable')) { knockDown(l); if (!l.prone) continue; trapped.add(l.id); notes.push(`${nm(l)} is knocked Prone by ${nm(cav)}'s charge (Knock to the Ground, Rules Manual p.73): Strikes against it are doubled.`); }
  const mc = winners.find(m => flag(m, 'monstrousCharge') && m.st.charged);
  if (mc) for (const l of losers) if (S(l).s < S(mc).s && !l.prone && !flag(l, 'immovable') && !await steadfast(l, 'Monstrous Charge', groups)) { knockDown(l); if (!l.prone) continue; trapped.add(l.id); notes.push(`${nm(l)} is knocked to the ground by ${nm(mc)} (Monstrous Charge).`); }
  // Irresistible Force: a War Beast that Trampled into this fight and wins it knocks Prone every loser with Strength up to its own
  const irr = winners.find(w => flag(w, 'warBeast') && w.st.charged);
  if (irr) for (const l of losers) if (l.alive && S(l).s <= S(irr).s && !l.prone && !flag(l, 'immovable')) { knockDown(l); if (l.prone) { trapped.add(l.id); notes.push(`${nm(l)} is knocked Prone by ${nm(irr)} (Irresistible Force).`); } }
  // a Chariot that Charged and wins the Combat knocks every enemy Infantry and Cavalry model in it Prone, Monsters excepted (Rules Manual p.100)
  const car = winners.find(w => flag(w, 'chariot') && w.st.charged);
  if (car) for (const l of losers) if (l.alive && !l.prone && !isMonster(l) && !flag(l, 'immovable')) { knockDown(l); if (l.prone) { trapped.add(l.id); notes.push(`${nm(l)} is knocked Prone by ${nm(car)} (Chariot).`); } }
  // Knocked Flying (Thrown Rider Table): a rider knocked Prone by Monstrous Charge, Irresistible Force... takes one Strength 3 hit
  for (const id of mounted) { const l = G.models[id]; if (l.alive && l.prone && !isCav(l)) await woundRoll({ str: 3, tgt: l, noMight: 1, groups, label: `Knocked Flying S3 → ${nm(l)}` }); }
  // "Let's put a maggot hole in your belly": Grishnákh alone (no supporters) knocks one 25mm enemy Prone on a 4+
  const gri = winners.find(w => flag(w, 'maggotHole') && w.alive && !w.prone && !w.fx.transfix && !w.st.knocked);
  if (gri && winners.length === 1 && !f.sup[win].some(i => G.models[i].alive) && !D.shielding[win]) {
    const pool = losers.filter(l => l.alive && !l.prone && !isCav(l) && U(l).base === 25);
    if (pool.length) {
      let t = pool[0];
      if (pool.length > 1) {
        if (isAI(win)) t = pool.slice().sort((a, b) => (isHero(b) - isHero(a)) || (b.w - a.w) || (S(b).f - S(a).f))[0];
        else t = G.models[+(await ask(`<h3>A maggot hole in your belly</h3><p>Which enemy does ${esc(nm(gri).split(',')[0])} try to knock down (4+)?</p><div class="btnrow col">${whoBtns(pool)}</div>`, win)).v] || t;
      }
      await rollGate(null, win, 'A maggot hole in your belly', { text: `${nm(t)} is knocked Prone`, need: 4 });
      const r = d6(), ok = r >= 4;
      groups.push({ label: `“Let’s put a maggot hole in your belly”: ${nm(t)} (4+)`, side: win, dice: [r], ok, res: ok ? 'knocked Prone' : 'stays up' });
      if (ok) { knockDown(t); if (t.prone) trapped.add(t.id); notes.push(`${nm(gri)} knocks ${nm(t)} to the ground: Strikes against it are doubled.`); log(`${nm(gri)} knocks ${nm(t)} to the ground.`, win); }
    }
  }
  // The Lure of Wealth (the Golden King): having lost the Duel he may spend a Will point; then no enemy may strike him in this fight
  const lured = new Set();
  if (!D.shielding[win]) for (const l of losers) {
    if (!l.alive || !flag(l, 'lure') || will(l) < 1) continue;
    const go = isAI(l.side) ? true : (await ask(`<h3>${esc(nm(l))}: The Lure of Wealth</h3><p>He lost the Duel. Spend a Will point (${will(l)} left) so that no enemy may make Strikes against him in this fight?</p><div class="btnrow"><button class="seal" data-v="y">Spend a Will point</button><button data-v="n">No</button></div>`, l.side)).v === 'y';
    if (!go) continue;
    spendWill(l, 1); lured.add(l.id); notes.push(`The Lure of Wealth: no Strikes may be made against ${nm(l)}.`); log(`The Lure of Wealth: ${nm(l)} spends a Will point; no one strikes him in this fight.`, l.side);
  }
  // Broken Mind (Denethor): his own army makes no Strikes against him
  for (const l of losers) if (sparedBy(win, l)) { lured.add(l.id); notes.push(`Broken Mind: ${nm(l)} is still a friend, so nobody strikes him.`); }
  if (lured.size) for (const [k, v] of contacts) contacts.set(k, v.filter(l => !lured.has(l.id)));
  const sl = losers.filter(l => !lured.has(l.id));   // the losers that may be struck
  // Frying Pan (Sam): instead of his Strikes he may hit one enemy Infantry model in the Combat (not a Monster); on a 4+ it cannot Move next turn
  const panned = new Set();
  if (!D.shielding[win]) for (const w of winners) {
    if (!flag(w, 'fryingPan') || !w.alive || w.prone || w.fx.transfix || w.st.knocked || bpa[w.id]) continue;
    const pool = losers.concat(f.sup[lose].map(i => G.models[i])).filter(l => l.alive && !isCav(l) && !isMonster(l) && kwHas(l, 'Infantry')); if (!pool.length) continue;
    const t = isAI(win) ? (window.AI && AI.fryingPan ? AI.fryingPan(w, pool, sl) : null)
      : G.models[+(await ask(`<h3>Frying Pan</h3><p>${esc(nm(w))} may use his Frying Pan instead of making Strikes: on a 4+ the enemy cannot Move during the following turn.</p><div class="btnrow col"><button class="seal" data-v="-1">Make Strikes</button>${whoBtns(pool)}</div>`, win)).v] || null;
    if (!t) continue;
    panned.add(w.id);
    await rollGate(null, win, 'Frying Pan', { text: nm(t), need: 4 });
    const r = d6(), ok = r >= 4;
    groups.push({ label: `Frying Pan: ${nm(t)} (4+)`, side: win, dice: [r], ok, res: ok ? 'stunned' : 'no effect' });
    if (ok) { t.stunT = G.turn + 1; notes.push(`${nm(w)} stuns ${nm(t)} with his Frying Pan: it cannot Move next turn.`); log(`${nm(w)} stuns ${nm(t)} with his Frying Pan.`, win); }
  }
  // Unstoppable and The Flames of Evil (the Dark Lord Sauron): instead of his Strikes
  const lordly = [];
  if (!D.shielding[win]) for (const w of winners) {
    if (!flag(w, 'darkLord') || !w.alive || w.prone || w.fx.transfix || w.st.knocked || bpa[w.id] || panned.has(w.id)) continue;
    const foes = sl.concat(f.sup[lose].map(i => G.models[i])).filter(l => l.alive), one = sl.filter(l => l.alive), friends = winners.concat(f.sup[win].map(i => G.models[i])).filter(o => o.alive && o !== w); if (!foes.length) continue;
    let k = null;
    if (isAI(win)) k = window.AI && AI.darkLord ? AI.darkLord(w, one, foes, friends, trapped) : null;
    else {
      const q = await ask(`<h3>${esc(nm(w))} wins</h3><p>He may make his ${S(w).a} Strikes, or use one of these instead.</p><p class="muted"><b>Unstoppable</b>: one Strength 8 hit on every other model in the Combat and on its supporters: ${foes.length} enem${foes.length === 1 ? 'y' : 'ies'}${friends.length ? ` and ${friends.length} friend${friends.length === 1 ? '' : 's'}` : ''}.</p><p class="muted"><b>The Flames of Evil</b>: one Strength 10 hit on one enemy; if it survives it is Set Ablaze and knocked Prone.</p>
        <div class="btnrow col"><button class="seal" data-v="n">Make Strikes</button><button data-v="u">Unstoppable</button>${one.map(o => `<button class="who" data-mid="${o.id}" data-v="${o.id}">The Flames of Evil: ${esc(nm(o))}</button>`).join('')}</div>`, win);
      k = q.v === 'n' ? null : q.v === 'u' ? { k: 'unstop' } : { k: 'flames', t: G.models[+q.v] };
    }
    if (!k) continue;
    panned.add(w.id); lordly.push([w, k, foes.concat(friends)]);
  }
  // Keep 'em for Later and Mince 'em Fine (The Three Trolls): instead of his Strikes
  const meals = [];
  if (!D.shielding[win]) for (const w of winners) {
    if (!flag(w, 'bagEnemy') || !w.alive || w.prone || w.fx.transfix || w.st.knocked || bpa[w.id]) continue;
    const pot = sl.concat(f.sup[lose].map(i => G.models[i])).filter(l => l.alive && !ownFriend(win, l)), bag = pot.filter(l => sl.includes(l) && !isCav(l) && !l.engine && U(l).base === 25 && !l.bagged && !meals.some(([, k]) => k.t === l));
    const k = await trollMeal(w, bag, pot, trapped); if (!k || !k.t) continue;
    panned.add(w.id); meals.push([w, k]);
  }
  // Embedded Axe (Bifur): instead of his Strikes he may headbutt one enemy involved in the Combat
  const butts = [];
  if (!D.shielding[win]) for (const w of winners) {
    if (!flag(w, 'embeddedAxe') || !w.alive || w.prone || w.fx.transfix || w.st.knocked || bpa[w.id]) continue;
    const pool = sl.concat(f.sup[lose].map(i => G.models[i])).filter(l => l.alive); if (!pool.length) continue;
    const t = isAI(win) ? (window.AI && AI.headbutt ? AI.headbutt(w, sl, trapped, D) : null)
      : G.models[+(await ask(`<h3>Embedded Axe</h3><p>${esc(nm(w))} may headbutt one enemy instead of making Strikes: one Strength 4 Strike, not doubled against a Trapped model.${w.axeFree ? '' : ' If it Wounds, the axe comes free from his skull.'}</p><div class="btnrow col"><button class="seal" data-v="-1">Make Strikes</button>${whoBtns(pool)}</div>`, win)).v] || null;
    if (t) { panned.add(w.id); butts.push([w, t]); }
  }
  // Flail (Bombur): instead of his Strikes a single Strike against each enemy model that was in the Combat
  // Berserker Blade (Uruk-hai Berserker): the same, but only when he used it two-handed, and only against the enemies he was Engaged with (no supporters)
  const sweeps = {};
  if (!D.shielding[win]) for (const w of winners) {
    const blade = flag(w, 'berserkerBlade') && D.use2h[w.id];
    if (!(flag(w, 'sweep') || blade) || !w.alive || w.prone || w.fx.transfix || w.st.knocked || bpa[w.id] || panned.has(w.id)) continue;
    const met = blade ? ((contacts.get(w.id) || []).length ? contacts.get(w.id) : sl) : sl.concat(f.sup[lose].map(i => G.models[i]));
    const pool = met.filter(l => l.alive && !ownFriend(win, l)); if (pool.length < 2) continue;
    const what = blade ? 'Berserker Blade' : 'Flail';
    const go = isAI(win) ? pool.length > S(w).a
      : (await ask(`<h3>${what}</h3><p>${esc(nm(w))} may swing his ${blade ? 'blade' : 'flail'} at everyone: a single Strike against each of the ${pool.length} enemies ${blade ? 'he was Engaged with' : 'in the Combat'}, instead of his ${S(w).a} normal Strikes.</p><div class="btnrow"><button class="seal" data-v="n">Make Strikes</button><button data-v="y">Strike each enemy once</button></div>`, win)).v === 'y';
    if (go) { sweeps[w.id] = pool; notes.push(`${nm(w)} swings his ${blade ? 'blade' : 'flail'}: a single Strike against each enemy.`); log(`${what}: ${nm(w)} strikes at each enemy in the Combat.`, win); }
  }
  // Mattock: before the Strikes a winner may give up its own to knock one enemy of the Combat down: both roll a D6 + Strength, equal or higher does it
  let hammers = D.shielding[win] ? [] : winners.filter(w => hasMattock(w) && w.alive && !w.prone && !w.fx.transfix && !w.st.knocked && !bpa[w.id] && !panned.has(w.id));
  while (hammers.length) {
    const pool = losers.concat(f.sup[lose].map(i => G.models[i])).filter(l => l.alive && !l.prone && !l.engine && !flag(l, 'immovable') && !ownFriend(win, l)); if (!pool.length) break;
    let c = null;
    if (isAI(win)) c = window.AI && AI.mattock ? AI.mattock(hammers, pool.filter(l => sl.includes(l)), winners.filter(w => w.alive && !w.prone && !w.fx.transfix && !w.st.knocked && !panned.has(w.id)).concat(f.sup[win].map(i => G.models[i]).filter(m => m.alive)), trapped) : null;
    else {
      const kinds = hammers.filter((w, i) => hammers.findIndex(o => o.uid === w.uid) === i), nmOf = shortNames(kinds.concat(pool));   // two Warriors of one kind are the same choice
      const q = await ask(`<h3>Mattock</h3><p>${hammers.length > 1 ? 'A model with a Mattock' : esc(nm(hammers[0]))} may try to knock an enemy down instead of making Strikes. Both roll a D6 and add their Strength; on an equal or higher total the enemy is Prone, and Strikes against it are doubled.</p>
        <div class="btnrow col"><button class="seal" data-v="n">Make Strikes</button>${kinds.flatMap(w => pool.map(l => `<button class="who" data-mid="${l.id}" data-v="${w.id}-${l.id}">${kinds.length > 1 ? esc(nmOf[w.id]) + ': k' : 'K'}nock down ${esc(nmOf[l.id])} <small>(Strength ${S(w).s} against ${S(l).s})</small></button>`)).join('')}</div>`, win);
      if (q.v !== 'n') { const [a, b] = q.v.split('-'); c = { w: G.models[+a], t: G.models[+b] }; }
    }
    if (!c || !c.w || !c.t) break;
    const { w, t } = c; panned.add(w.id); hammers = hammers.filter(o => o !== w);
    await rollGate(null, 'any', 'Mattock', { text: `${nm(w)} against ${nm(t)}: a D6 + Strength each` });
    const a = d6(), b = d6(), sw = S(w).s, st = S(t).s, ok = a + sw >= b + st;
    groups.push({ label: `Mattock: ${nm(w)} (D6 + ${sw})`, side: win, dice: [a] }, { label: `${nm(t)} (D6 + ${st})`, side: lose, dice: [b], ok, res: ok ? 'knocked Prone' : 'stays up' });
    if (ok) { await knockOver(t, groups, w); if (t.prone) trapped.add(t.id); notes.push(`${nm(w)} knocks ${nm(t)} down with his Mattock: Strikes against it are doubled.`); }
    else notes.push(`${nm(w)} swings his Mattock at ${nm(t)}, who keeps his feet.`);
    log(`Mattock: ${nm(w)} ${ok ? 'knocks' : 'fails to knock'} ${nm(t)} down (${a + sw} against ${b + st}).`, win);
  }
  // Morgul Blade: once per game, declared before Strikes; all Strikes go to one enemy, a Wound slays it outright
  const mblade = {};
  if (!D.shielding[win]) for (const w of winners) {
    if (!w.gear.morgulBlade || w.morgulUsed || !w.alive || w.prone || w.fx.transfix || w.st.knocked || bpa[w.id]) continue;
    const tg = ((contacts.get(w.id) || []).length ? contacts.get(w.id) : sl).filter(x => x.alive); if (!tg.length) continue;
    let t = null;
    if (isAI(win)) t = window.AI && AI.morgulBlade ? AI.morgulBlade(w, tg, trapped) : null;
    else { const q = await ask(`<h3>Morgul Blade</h3><p>${esc(nm(w))} may draw the Morgul Blade (once per game). All his Strikes go to one enemy${isCav(w) ? ', with the rider’s Strength and Attacks' : ''}; a Wound that is not prevented slays it outright.</p><div class="btnrow col">${tg.map(o => `<button data-v="${o.id}">${esc(nm(o))} · ${o.w} Wound${o.w > 1 ? 's' : ''}${trapped.has(o.id) ? ' · Trapped' : ''}</button>`).join('')}<button class="seal" data-v="n">Keep it sheathed</button></div>`, win); t = q.v === 'n' ? null : G.models[+q.v] || null; }
    if (!t) continue;
    mblade[w.id] = t.id; w.morgulUsed = 1;
    notes.push(`${nm(w)} strikes ${nm(t)} with the Morgul Blade: a Wound slays outright.`); log(`${nm(w)} draws the Morgul Blade against ${nm(t)}.`, win);
  }
  // Defend the White City! (Irolas): if he shielded and wins the Combat, he makes a single Strike against one enemy model that was involved in it
  const dwc = {};
  if (D.shielding[win]) for (const w of winners) {
    if (!flag(w, 'defendWhiteCity') || !w.alive || w.prone || w.fx.transfix || w.st.knocked || bpa[w.id]) continue;
    const tg = ((contacts.get(w.id) || []).length ? contacts.get(w.id) : sl).filter(x => x.alive); if (!tg.length) continue;
    let t = null;
    if (isAI(win)) t = tg.slice().sort((a, b) => (trapped.has(b.id) - trapped.has(a.id)) || (a.w - b.w))[0];
    else { const q = await ask(`<h3>Defend the White City!</h3><p>${esc(nm(w))} shielded without a shield. If he wins the Combat, he makes a single Strike against one enemy model that was involved in it.</p><div class="btnrow col">${tg.map(o => `<button data-v="${o.id}">${esc(nm(o))} · ${o.w} Wound${o.w > 1 ? 's' : ''}</button>`).join('')}</div>`, win); t = G.models[+q.v] || null; }
    if (!t) continue;
    dwc[w.id] = t.id;
    notes.push(`${nm(w)} makes a single Strike against ${nm(t)} (Defend the White City!).`); log(`${nm(w)} defends the White City: one Strike against ${nm(t)}.`, win);
  }
  // The Oakenshield: if Thorin shielded with it and wins the Combat, he may inflict a single Strength 4 hit on one enemy model involved in it
  if (D.shielding[win]) for (const w of winners) {
    if (!w.gear.oakenshield || !w.alive || w.prone || w.fx.transfix || w.st.knocked) continue;
    const tg = sl.concat(f.sup[lose].map(i => G.models[i])).filter(x => x.alive && !ownFriend(win, x)); if (!tg.length) continue;
    let t = tg[0];
    if (tg.length > 1) {
      if (isAI(win)) t = tg.slice().sort((a, b) => a.w - b.w || (window.AI && AI.worth ? AI.worth(b, win) - AI.worth(a, win) : 0))[0];
      else t = G.models[+(await ask(`<h3>The Oakenshield</h3><p>${esc(nm(w))} shielded and won. Which enemy suffers a single Strength 4 hit?</p><div class="btnrow col">${whoBtns(tg)}</div>`, win)).v] || t;
    }
    notes.push(`The Oakenshield: ${nm(w)} strikes back at ${nm(t)} (one Strength 4 hit).`); log(`The Oakenshield: ${nm(w)} strikes back at ${nm(t)}.`, win);
    await woundRoll({ src: w, str: 4, tgt: t, part: isCav(t) ? easier(4, t) : 'rider', groups, label: `The Oakenshield S4 → ${nm(t)}` });
  }
  // over a Barrier: an In The Way Test for every Strike of the attacker and of those who support him
  const pastBarrier = async (w, t) => {
    if (!held || w.side !== B.a.side) return true;
    if (flag(w, 'supremeAgility')) return true;
    await rollGate(groups, w.side, 'Strikes', { text: 'Over the Barrier: each Strike must first get past it', need: 4 });
    let r = d6(); const was = r; if (r < 4) r = await askMight(w, r, 4, 'In The Way Test');
    groups.push({ label: `In The Way: ${nm(w)} → ${nm(t)} (4+)`, side: w.side, dice: [r], ...raised(was, r), ok: r >= 4, res: r >= 4 ? 'past the barrier' : 'hits the barrier' });
    return r >= 4;
  };
  // the winning player chooses whom each model strikes
  const aim = {}, autoPick = (tg) => strikable(tg).sort((a, b) => (trapped.has(b.id) - trapped.has(a.id)) || (a.w - b.w))[0];
  if (!D.shielding[win]) {
    const list = [];
    for (const w of winners) {
      if (w.prone || !w.alive || w.fx.transfix || w.st.knocked || bpa[w.id] || mblade[w.id] != null || panned.has(w.id) || sweeps[w.id]) continue;
      const tg = strikable((contacts.get(w.id) || []).length ? contacts.get(w.id) : sl);
      if (tg.length > 1) list.push({ m: w, tg });
    }
    for (const id of f.sup[win]) { const sp = G.models[id], tg = strikable(sl); if (sp.alive && tg.length > 1) list.push({ m: sp, tg, sup: 1 }); }
    // the NPC spreads or focuses its Strikes where they slay the most, the player chooses by hand
    if (list.length && isAI(win)) { if (window.AI && AI.strikeAim) Object.assign(aim, AI.strikeAim(list, trapped, win) || {}); }
    else if (list.length) { Object.assign(aim, await askStrikes(list, trapped, autoPick, win)); (groups.rolled = groups.rolled || {})[win] = 1; }   // its button already reads "Roll dice"
    // the text of the "Roll dice" question (woundRoll), which stands for every Strike of this side
    const hitters = winners.filter(w => w.alive && !w.prone && !w.fx.transfix && !w.st.knocked && !panned.has(w.id)).concat(f.sup[win].map(i => G.models[i]).filter(m => m.alive));
    groups.strikes = `${SIDE[win].naam} won the Duel. Now roll To Wound for ${hitters.map(w => nm(w).split(',')[0]).join(', ')}`; groups.strikers = hitters.length;
  }
  for (const [w, t] of butts) { if (!t.alive) continue; if (await pastBarrier(w, t)) await headbutt(w, t, groups, notes); }
  for (const [w, k] of meals) await doTrollMeal(w, k, groups, notes);
  for (const [w, k, all] of lordly) await lordOfBattle(w, k, all, groups, notes);
  for (const w of winners) {
    if (w.prone) { w.prone = 0; setProne(w); notes.push(`${nm(w)} stands up instead of striking.`); continue; }
    if (!w.alive || w.fx.transfix || (D.shielding[win] && dwc[w.id] == null) || w.st.knocked || panned.has(w.id)) continue;
    const tg = (contacts.get(w.id) || []).length ? contacts.get(w.id) : sl;
    /* Goblin Crew (Catapult Troll): after its Strikes D6 more at Strength 3, at the enemy it was aimed at and then at the easiest one left */
    const goblinCrew = async () => {
      if (!flag(w, 'goblinCrew') || !w.alive || !strikable(tg).length) return;
      await rollGate(groups, w.side, 'Goblin Crew', { text: 'D6 more Strikes at Strength 3' });
      const n = d6(); groups.push({ label: `Goblin Crew: ${n} more Strike${n > 1 ? 's' : ''} at Strength 3`, side: w.side, dice: [n] });
      for (let i = 0; i < n; i++) {
        const t = tg.find(x => x.id === aim[w.id] && x.alive) || autoPick(tg); if (!t) break;
        for (let k = 0; k < (trapped.has(t.id) ? 2 : 1) && t.alive; k++) if (await pastBarrier(w, t)) await woundRoll({ src: w, str: 3, tgt: t, part: isCav(t) ? easier(3, t) : 'rider', noMight: 1, strike: 1, groups, label: `Goblin Crew → ${nm(t)}` });
      }
    };
    if (bpa[w.id]) { await doBpaStrike(w, bpa[w.id], groups, notes); await goblinCrew(); continue; }
    let str = S(w).s; const ud = U(w).melee, mb = mblade[w.id] != null ? G.models[mblade[w.id]] : null;
    if (mb && isCav(w)) str = U(w).stats[3] - (w.withered || 0);   // the Morgul Blade uses the rider's Strength
    if (ud.glamdring) str++;
    if (w.gear.sting) str++;
    if (w.st.axemen) str++;   // The King's Axemen (Dwalin)
    if (w.fx.hstrength) str = Math.min(10, str * 2);
    str = elkStrength(w, str);   // Majestic Steed (Great Elk)
    if (w.fx.bladewrath) str = 6;
    if (flag(w, 'gauntlets')) str = 10;   // Metal Gauntlets (Catapult Troll)
    const mod = D.use2h[w.id] ? 1 : 0;
    const natReroll = !!w.fx.forFrodo || (!!passOn(w) && w.pass.uid === 'pippin') || ((kwHas(w, 'Dunland') || w.uid === 'oathmaker') && alive('evil').some(o => o.uid === 'saruman') && G.sides.evil.key === 'WH')
      || (flag(w, 'twin') && alive(w.side).some(o => o.uid === flag(w, 'twin') && edge(o, w) <= 3));
    const friendRe = fatherSon(w) || flag(w, 'friendOf') && alive(w.side).some(o => o.uid === flag(w, 'friendOf') && edge(o, w) <= 3);
    const horseRe = kwHas(w, 'Dunland') && alive(w.side).some(o => flag(o, 'goForHorse') && edge(o, w) <= 3);
    let attacks = (mb && isCav(w) ? U(w).stats[5] : S(w).a) - grasperOff(w, D.use2h[w.id]);
    if (ud.type === 'gimli' && !D.use2h[w.id]) attacks = 3;
    if (ud.type === 'twin' && D.twin && D.twin[w.id] === 'three') attacks = 3;
    if (!held && cavExtra(w, losers)) attacks++;
    if (chargeBonus(w)) attacks++;
    if (D.glaive && D.glaive[w.id] === 'strikes') attacks++;   // Elven glaive
    if (losers.some(t => touching(w, t) && chalFoe(w, t))) attacks++;
    if (flag(w, 'whirl') && D.dice[win].some(d => d.mid === w.id && d.nat === 6)) { attacks *= 2; notes.push(`Whirl of Blades: ${nm(w)} rolled a natural 6 and strikes twice as often.`); log(`Whirl of Blades: ${nm(w)} strikes twice as often.`, w.side); }
    if (dwc[w.id] != null) attacks = 1;
    const pick = () => { if (mb) return mb.alive ? mb : null; if (dwc[w.id] != null) return G.models[dwc[w.id]].alive ? G.models[dwc[w.id]] : null; const a = aim[w.id] != null ? tg.find(x => x.id === aim[w.id] && x.alive) : null; return a || autoPick(tg); };
    const first = pick();
    if (first && trapped.size) notes.push(`${nm(w)}: ${attacks} Attack${attacks > 1 ? 's' : ''} – each one is aimed at one model, with two To Wound rolls if it is Prone or Trapped.`);
    const strikeAt = async (t, free, seb) => {
        if (!await pastBarrier(w, t)) return;
        if (seb) return woundRoll({ src: w, str: 1, tgt: t, part: isCav(t) ? easier(1, t) : 'rider', noMight: 1, strike: 1, groups, label: `Sebastian → ${nm(t)}` });
        const part = isCav(t) ? easier(str, t) : 'rider';
        let m2 = mod;
        m2 += hatredOf(w, t) + warCry(w) + dolGuldurMod(w, t);
        if (flag(w, 'countGimli') && alive('good').some(o => o.uid === 'legolas') && w.kills < (G.models.find(o => o.uid === 'legolas') || { kills: 0 }).kills) m2++;
        m2 += lorienMod(w) + allianceMod(w, t) + (chalFoe(w, t) ? 1 : 0) + (w.fx.callous ? 1 : 0) + scoutsMod(w, f);
        if (flag(w, 'backstab') && trapped.has(t.id)) m2++;
        if (w.st.mindless) m2++;   // Mindless Killers: +1 To Wound with Strikes, and failed rolls are re-rolled
        if (hordesOfMordor(w, f, win) || ruthlessSavagery(w, f, win)) m2++;
        const vsMount = part === 'mount', ancient = ancientFoe(w, t);   // a flag may name one race or several (Ancient Enemies (Dwarf)(Elf))
        if (vsMount && w.gear.pike && t.st.charged) m2++;   // Pike (p.79): +1 To Wound against the Mount of a Cavalry model that Charged
        // Captain of the Citadel Guard (Irolas, Minas Tirith): friendly Citadel Guard within 3" of Irolas get +1 To Wound in Strikes
        if (w.uid === 'citadel_guard' && alive(w.side).some(o => o.uid === 'irolas' && edge(o, w) <= 3 + 1e-6)) { m2++; if (!groups.some(g => g.label && g.label.startsWith('Captain of the Citadel Guard'))) groups.push({ label: `Captain of the Citadel Guard: Irolas is near, +1 To Wound`, side: w.side, dice: [] }); }
        // Son of Gondor (Boromir, Minas Tirith): +1 To Wound in a turn in which he Charges
        if (flag(w, 'sonOfGondor') && w.st.charged) { m2++; if (!groups.some(g => g.label && g.label.startsWith('Son of Gondor'))) groups.push({ label: `Son of Gondor: ${nm(w)} charged, +1 To Wound`, side: w.side, dice: [] }); }
        await woundRoll({ src: w, str, tgt: t, part, iAmTheMaster: await chooseMaster(w, t), mod: m2, once: lordWest(D, w) || hoardOnce(D, w), natReroll: ancient || natReroll || dolGuldurNat(w) || ruthlessAssault(w, t, trapped) || yanad(w) || hurinGuarded(w) || !!w.gear.lorienGuard || stanceRe(w) || (vsMount && flag(w, 'slayHorses') && isCav(w)) || allianceRe(w, f), failReroll: friendRe || (trapped.has(t.id) && trollHas(w, 'cunning')) || (w.uid === 'tauriel' && armyOf(w) === 'AR') || (w.uid === 'faramir' && (!!G.sides[w.side].broken || brokenNow(w.side))) || !!w.fx.enchant || (vsMount && horseRe) || !!(D.unh && D.unh[w.id]) || flag(w, 'venom') || flag(w, 'baneKings') || !!w.st.mindless || orcTime(w) || dolGuldurRe(w, t), strike: 1,
          cleave: !!flag(w, 'cleave'), grasper: !!w.gear.grasper && !D.use2h[w.id], bane: baneVs(w, t, D.use2h[w.id]), anduril: ud.anduril, guthwine: ud.guthwine, trollSpear: !!w.gear.trollSpear, mighty: !!(w.gear.club || ((w.gear.flail || flag(w, 'whiteSword')) && D.use2h[w.id])) || executioner(D, w, win), morgul: mb ? 1 : flag(w, 'drainSoul') ? 'soul' : 0, groups, label: `${nm(w)}${mb ? ' (Morgul Blade)' : ''} → ${vsMount ? MOUNTS[t.mount.key].naam : nm(t)}${free ? ' (free Strike)' : ''}` });
        // Crushing Club and Stone Flail: remember whom they struck, for the end of the Combat (afterStrikes)
        if (t.alive && (w.gear.club || (w.gear.flail && D.use2h[w.id]))) (w.st.struck = w.st.struck || []).push(t.id);
    };
    if (sweeps[w.id]) { for (const t of sweeps[w.id]) for (let k = 0, n = trapped.has(t.id) ? 2 : 1; k < n && t.alive && w.alive; k++) await strikeAt(t); continue; }
    for (let i = 0; i < attacks; i++) {
      const t = pick(); if (!t) break;
      const n = trapped.has(t.id) ? 2 : 1;
      // Rules Manual p.52: a Strike against a Trapped model is two To Wound rolls against that same model. If the first
      // roll slays it, the second is lost: it never goes to another model, so a model slays at most one enemy per Attack.
      for (let k = 0; k < n && t.alive; k++) {
        await strikeAt(t);
        // Monsters in Combat (Rules Manual p.89): a Strike that slays gives one free Strike against each model that was Supporting the slain one
        if (t.alive || !w.alive || !isMonster(w) || flag(w, 'warBeast')) continue;
        for (const s of f.sup[lose].filter(id => (f.supOf || {})[id] === t.id).map(id => G.models[id]).filter(o => o.alive)) {
          log(`${nm(w)} strikes on at ${nm(s)}, who was supporting ${nm(t)}.`, w.side);
          await strikeAt(s, 1);
        }
      }
    }
    await goblinCrew();
    if (flag(w, 'sebastian') && w.alive) { const t = pick(); if (t) for (let k = 0, n = trapped.has(t.id) ? 2 : 1; k < n && t.alive; k++) await strikeAt(t, 0, 1); }   // Sebastian: one more Strike at Strength 1
  }
  for (const id of f.sup[win]) {
    const s = G.models[id]; if (!s.alive || D.shielding[win]) continue;
    const t = (aim[id] != null && G.models[aim[id]].alive ? G.models[aim[id]] : null) || strikable(sl).sort((a, b) => a.w - b.w)[0]; if (!t) break;
    if (!await pastBarrier(s, t)) continue;
    const nT = trapped.has(t.id) ? 2 : 1;   // Rules Manual p.51: a Trapped model takes two To Wound rolls per Strike, the Supporting spear's single Strike included
    for (let k = 0; k < nT && t.alive; k++) await woundRoll({ src: s, str: s.fx.bladewrath ? 6 : S(s).s, tgt: t, part: isCav(t) ? easier(S(s).s, t) : 'rider', mod: hatredOf(s, t) + warCry(s) + dolGuldurMod(s, t) + lorienMod(s) + allianceMod(s, t) + (s.fx.callous ? 1 : 0) + scoutsMod(s, f) + (ruthlessSavagery(s, f, win) ? 1 : 0) + foeSpearMod(s, t, f) + wallOfSteel(s), natReroll: ancientFoe(s, t) || !!s.gear.lorienGuard || ruthlessAssault(s, t, trapped) || yanad(s) || allianceRe(s, f) || stanceRe(s), failReroll: !!s.fx.enchant || flag(s, 'venom') || flag(s, 'baneKings') || orcTime(s) || dolGuldurRe(s, t), cleave: !!flag(s, 'cleave'), bane: baneVs(s, t), strike: 1, groups, label: `${nm(s)} (support) → ${nm(t)}` });
  }
  // pushed over the edge of a drop (Rules Manual p.33-34): the Strikes came first, now the model falls (p.17)
  for (const { l, sp } of falls) {
    if (!l.alive) continue;
    doBackAway(l, { x: sp.x, z: sp.z, mw: [] }, notes);
    const n = 1 + Math.max(0, Math.floor(sp.drop - l.height));
    log(`${nm(l)} falls over the edge (${n} Strength 3 hit${n > 1 ? 's' : ''}).`, l.side);
    for (let i = 0; i < n && l.alive; i++) await woundRoll({ str: 3, tgt: l, noMight: 1, groups, label: `Falling S3 → ${nm(l)}` });
    if (l.alive) { l.prone = 1; setProne(l); G.ver++; }
  }
  await flushThrown(groups);   // a rider knocked over before Strikes loses his Strikes at once
  await afterStrikes(f, win, trapped, groups, notes);
  // Beorn's Fury (Radagast's Alliance): he killed every model he was Engaged in Combat with
  for (const b of winners.filter(w => w.alive && armyOf(w) === 'RA' && ['beorn', 'beorn_bear'].includes(w.uid))) {
    const foes = contacts.get(b.id) || [];
    if (foes.length && foes.every(o => !o.alive && o.slayer === b.id)) { b.fury = G.turn; notes.push(`Beorn’s Fury: ${nm(b)} may declare a free Heroic Move next turn.`); log(`Beorn’s Fury: ${nm(b)} killed everyone he fought and may declare a free Heroic Move next turn.`, b.side); }
  }
  // Fury of the Elvenking (Thranduil): outnumbered, and he slew everyone he was Engaged with
  for (const b of winners.filter(w => w.alive && flag(w, 'elvenkingFury') && w.st.outnum)) {
    const foes = contacts.get(b.id) || [];
    if (foes.length && foes.every(o => !o.alive && o.slayer === b.id)) { b.elvenking = G.turn; notes.push(`Fury of the Elvenking: ${nm(b)} may declare a free Heroic Combat next turn.`); log(`Fury of the Elvenking: ${nm(b)} slew everyone he fought and may declare a free Heroic Combat next turn.`, b.side); }
  }
  await flushThrown(groups);
  // Trapped (Rules Manual, Trapped section): once the Strikes are made, a Trapped model that is still alive is slightly separated
  // from the enemies touching it, so they are no longer in base contact. The enemy moves, the Trapped model stays where it is.
  for (const id of trapped) { const t = G.models[id]; if (!t || !t.alive) continue;
    for (const w of winners.filter(w => w.alive && touching(w, t))) separateSlightly(w, t); }
  await finalBlows(f, groups, notes);
  if (B && B.a.alive) await afterBarrier(B, notes);
  f.done = 1;
  let hcWin = null;
  // Rules Manual, Heroic Combat section: the winning side must have a Hero who declared Heroic Combat in this fight; War Beasts (and Chariots) never move
  // on it, and a model that already had its Heroic Combat move this turn may fight again but not move.
  const hcHero = f.hc ? f.hc.map(id => G.models[id]).find(h => h.alive && h.side === win) : null;
  if (hcHero && losers.every(l => !l.alive)) { hcWin = winners.filter(w => w.alive && !w.st.visage && !flag(w, 'warBeast') && !flag(w, 'chariot') && w.st.hcMoved !== G.turn && f.hc.some(id => G.models[id].alive && G.models[id].side === win && !snubs(G.models[id], w)) && (!hcHero.ringOn || w.id === hcHero.id)).map(w => w.id);
    if (!hcWin.length) hcWin = null;   // every winner already had a Heroic Combat move this turn: nobody moves
    if (hcWin) { notes.push('Heroic Combat succeeds: the winners may move or charge again.');
      for (const id of hcWin) { const o = G.models[id]; o.st.hcMoved = G.turn; if (flag(o, 'cunningMind') && id !== hcHero.id) { o.st.cunning = 0; await cunningMind(o, 'gains from a friend’s Heroic Combat'); } } } }
  // Sam's Let him go (Fellowship): a successful Heroic Combat sends him to Frodo's Combat instead of the usual Heroic Combat move
  if (hcWin && f.letGo != null) for (const h of (f.letGoers || [hcHero.id]).map(id => G.models[id]).filter(h => h.alive && hcWin && hcWin.includes(h.id))) {
    const j = (f.letTo || {})[h.id] || { id: f.letGo, rule: (JOIN_COMBAT.find(J => J.uid === h.uid) || {}).rule }, ward = G.models[j.id];
    if (!ward.alive) continue;   // nobody to go to: he moves as in any Heroic Combat
    if (ward.side !== h.side) {   // Hunt the Ringbearer: he must Charge him, if he still can
      if (!await huntCharge(h, ward)) continue;
      notes.push(`${j.rule}: ${nm(h)} charges ${nm(ward)}.`); hcWin = hcWin.filter(id => id !== h.id); if (!hcWin.length) hcWin = null; continue;
    }
    if (hcWin.includes(ward.id)) {   // his friend fought beside him and Moves now too: he follows once the others have Moved (endHcMove)
      D.hcJoin = { id: h.id, to: ward.id }; hcWin = hcWin.filter(id => id !== h.id); notes.push(`${j.rule}: ${nm(h)} follows ${nm(ward)} after his Move.`); continue;
    }
    notes.push(`${j.rule}: ${nm(h)} makes his Move to join the Combat of ${nm(G.models[j.id])}.`); await letHimGo(h, j.id); hcWin = hcWin.filter(id => id !== h.id); if (!hcWin.length) hcWin = null;
  }   // the other winners move as in any Heroic Combat
  D.hcWin = hcWin;
  // Monstrous Rampage (Harad): the Mûmak itself is affected by the Heroic Combat its rider declared, so it Tramples again
  const ramp = f.hc ? f.hc.map(id => G.models[id]).find(h => h.alive && h.side === win && h.st.rampage && h.on != null && G.models[h.on].alive && winners.includes(G.models[h.on])) : null;
  if (ramp && losers.every(l => !l.alive)) { D.rampage = ramp.on; notes.push(`Monstrous Rampage: ${nm(G.models[ramp.on])} Tramples on, straight ahead.`); }
  log(`${SIDE[win].naam} wins the Duel (${why}).`, win);
  tray('Duel', groups);
  return finishDuel(win, why, notes, groups);
}
/* once the Strikes over a Barrier are done: the attacker Backs Away, whoever won; if the defender is slain he may cross and take his place */
async function afterBarrier(B, notes) {
  const { a, d } = B;
  if (d.alive) {
    if (!B.safe || a.prone || flag(a, 'immovable')) return;
    const sp = backAwaySpot(a, [d]); if (sp) { doBackAway(a, sp, notes); notes.push(`${nm(a)} Backs Away from the defended position.`); }
    G.ver++; return;
  }
  if (!B.cross || a.prone || a.fx.transfix || a.st.knocked || flag(a, 'warBeast') || blockedAt(B.x, B.z, a, 0)) return;
  if (!isAI(a.side) && (await ask(`<h3>Cross over?</h3><p>${esc(nm(d))} is slain. ${esc(nm(a))} may cross and take the place he defended.</p><div class="btnrow"><button class="seal" data-v="y">Cross over</button><button data-v="n">Stay here</button></div>`, a.side)).v !== 'y') return;
  const x0 = a.x, z0 = a.z; a.x = B.x; a.z = B.z; animPath(a, [[x0, z0], [a.x, a.z]]); G.ver++;
  notes.push(`${nm(a)} crosses and takes the place of ${nm(d)}.`); log(`${nm(a)} crosses over and takes the place of ${nm(d)}.`, a.side);
}
/* Brutal Power Attacks that replace a model's Strikes without ending the fight: Rend, Gaping Maw, Unstoppable Momentum */
async function doBpaStrike(w, ch, groups, notes) {
  if (ch.k === 'rend') return doRend(w, ch.t, groups);
  if (ch.k === 'crush') return doCrush(w, ch.t, groups);
  if (ch.k === 'maw') return doMaw(w, ch.t, groups, notes);
  if (ch.k === 'momentum') return doMomentum(w, groups, notes);
  if (ch.k === 'web') return doWeb(w, ch.t, groups, notes);
  if (ch.k === 'roast') return doRoast(w, ch.t, groups, notes);
  if (ch.k === 'squash') return doSquash(w, ch.foes, groups, notes);
}
/* Caught in a Web (Shelob): instead of Strikes, one enemy of the Combat suffers a Strength 8 hit and, if it survives, is Paralysed
   (it does not recover just because Shelob is gone) */
async function doWeb(w, t, groups, notes) {
  if (!t || !t.alive || !w.alive) return;
  log(`${nm(w)} wraps ${nm(t)} in her web.`, w.side);
  await woundRoll({ src: w, str: 8, tgt: t, part: 'rider', groups, label: `Caught in a Web S8 → ${nm(t)}` });
  if (t.alive && !t.paralysed && !await steadfast(t, 'the Web', groups)) { paralyse(t); notes.push(`Caught in a Web: ${nm(t)} is Paralysed.`); }
}
/* Gaping Maw: one enemy on a 25mm base suffers a Wound on a 2+; if not prevented it is swallowed whole and the Drake heals a Wound */
async function doMaw(w, t, groups, notes) {
  if (!t || !t.alive || !w.alive) return;
  await rollGate(groups, w.side, 'Gaping Maw', { text: nm(t), need: 2 });
  const r = d6(), ok = r >= 2;
  groups.push({ label: `Gaping Maw: ${nm(w)} → ${nm(t)} (2+)`, side: w.side, dice: [r], ok, res: ok ? 'a Wound' : 'misses' });
  log(`${nm(w)} snaps at ${nm(t)} with its Gaping Maw${ok ? '' : ', and misses'}.`, w.side);
  if (!ok || await steadfast(t, 'the Gaping Maw', groups)) return;
  await wound(t, 'rider', w, groups, { slay: 1 });
  if (!t.alive) { notes.push(`${nm(t)} is swallowed whole by ${nm(w)}.`); if (w.alive && w.w < w.wMax) { w.w++; log(`${nm(w)} regains a Wound.`, w.side); } }
}
/* Unstoppable Momentum: a Strength 9 hit on every enemy Smaug is Engaged with (a Cavalry model: rider and Mount) */
async function doMomentum(w, groups, notes) {
  const foes = alive(other(w.side)).filter(o => touching(o, w));
  log(`${nm(w)} crashes through his foes with Unstoppable Momentum.`, w.side);
  notes.push(`Unstoppable Momentum: a Strength 9 hit on ${foes.length} enem${foes.length === 1 ? 'y' : 'ies'}.`);
  for (const o of foes) {
    const cav = isCav(o);
    await woundRoll({ src: w, str: 9, tgt: o, groups, noMight: 1, label: `Unstoppable Momentum S9 → ${nm(o)}` });
    if (cav && o.alive && isCav(o)) await woundRoll({ src: w, str: 9, tgt: o, part: 'mount', groups, noMight: 1, label: `Unstoppable Momentum S9 → ${MOUNTS[o.mount.key].naam}` });
  }
}
/* Unstoppable (k: 'unstop') and The Flames of Evil (k: 'flames', t): what the Dark Lord Sauron does instead of his Strikes. These are hits, not Strikes */
async function lordOfBattle(w, k, all, groups, notes) {
  if (k.k === 'unstop') {
    log(`Unstoppable: ${nm(w)} sweeps everyone aside.`, w.side); notes.push(`Unstoppable: a Strength 8 hit on ${all.length} model${all.length === 1 ? '' : 's'}.`);
    for (const o of all) {
      if (!o.alive) continue; const cav = isCav(o);
      await woundRoll({ src: w, str: 8, tgt: o, groups, label: `Unstoppable S8 → ${nm(o)}` });
      if (cav && o.alive && isCav(o)) await woundRoll({ src: w, str: 8, tgt: o, part: 'mount', groups, label: `Unstoppable S8 → ${MOUNTS[o.mount.key].naam}` });
    }
    return;
  }
  const t = k.t; if (!t || !t.alive) return;
  log(`The Flames of Evil: ${nm(w)} engulfs ${nm(t)}.`, w.side); notes.push(`The Flames of Evil: a Strength 10 hit on ${nm(t)}.`);
  await woundRoll({ src: w, str: 10, tgt: t, part: isCav(t) ? easier(10, t) : 'rider', groups, label: `The Flames of Evil S10 → ${nm(t)}` });
  if (!t.alive) return;
  if (flag(t, 'fireImmune')) groups.push({ label: `${nm(t)}: immune to fire`, side: t.side, dice: [] }); else t.ablaze = 1;
  await knockOver(t, groups, w); G.ver++;
}
/* after the Strikes: Callous Leadership takes its toll, a Trapped Cave Drake lashes out, the Dweller in the Dark feeds */
/* step a model straight away from one it touches, the least that breaks base contact (up to 1″); if nothing clear, it stays */
function separateSlightly(w, t) {
  const x0 = w.x, z0 = w.z, dx = w.x - t.x, dz = w.z - t.z, L = Math.hypot(dx, dz) || 1;
  for (let s = .05; s <= 1 + 1e-6; s += .05) {
    const x = x0 + dx / L * s, z = z0 + dz / L * s;
    if (blockedAt(x, z, w, 1)) break;
    w.x = x; w.z = z;
    if (!touching(w, t)) { G.ver++; return true; }
  }
  w.x = x0; w.z = z0; return false;
}
async function afterStrikes(f, win, trapped, groups, notes) {
  const lose = other(win);
  // Crushing Club (Gundabad Troll): a model struck and not slain is knocked Prone on a 3+; Stone Flail (Azog): always
  for (const id of f[win]) {
    const w = G.models[id]; if (!w.st.struck) continue;
    const hit = [...new Set(w.st.struck)].map(i => G.models[i]).filter(o => o.alive && !o.prone); w.st.struck = null;
    for (const o of hit) {
      let ok = true;
      if (w.gear.club) { await rollGate(groups, win, 'Crushing Club', { text: nm(o), need: 3 }); const r = d6(); ok = r >= 3; groups.push({ label: `Crushing Club: ${nm(o)} (3+)`, side: win, dice: [r], ok, res: ok ? 'knocked Prone' : 'keeps standing' }); }
      if (!ok || await steadfast(o, w.gear.club ? 'the Crushing Club' : 'the Stone Flail', groups)) continue;
      notes.push(`${w.gear.club ? 'Crushing Club' : 'Stone Flail'}: ${nm(o)} is knocked Prone.`); await knockOver(o, groups, w);
    }
  }
  for (const side of ['good', 'evil']) for (const id of f[side]) if (G.models[id].st.flail) G.models[id].st.flail = 0;
  // Headbutt (Dáin): he won the Duel but an enemy still lives: one of them on a 25 mm base is knocked Prone on a 5+
  for (const id of f[win]) {
    const w = G.models[id]; if (!w.alive || !flag(w, 'headbutt') || w.fx.transfix || w.st.knocked) continue;
    const pool = f[lose].map(i => G.models[i]).filter(o => o.alive && !o.prone && !isCav(o) && U(o).base === 25); if (!pool.length) continue;
    const t = pool.length === 1 ? pool[0] : isAI(win) ? pool.slice().sort((a, b) => isHero(b) - isHero(a) || S(b).f - S(a).f)[0]
      : G.models[+(await ask(`<h3>Headbutt</h3><p>Which enemy does ${esc(nm(w).split(',')[0])} headbutt (5+: knocked Prone)?</p><div class="btnrow col">${whoBtns(pool)}</div>`, win)).v] || pool[0];
    await rollGate(groups, win, 'Headbutt', { text: nm(t), need: 5 });
    const r = d6(), ok = r >= 5; groups.push({ label: `Headbutt: ${nm(t)} (5+)`, side: win, dice: [r], ok, res: ok ? 'knocked Prone' : 'keeps standing' });
    if (ok) { await knockOver(t, groups, w); notes.push(`Headbutt: ${nm(t)} is knocked Prone.`); }
  }
  for (const id of f[win].concat(f.sup[win])) {
    const v = G.models[id]; if (!v.st.venom) continue;
    const hit = [...new Set(v.st.venom)].map(i => G.models[i]).filter(o => o.alive); v.st.venom = null;
    if (!hit.length) continue;
    let t = hit[0];
    if (hit.length > 1) {
      if (isAI(win)) t = hit.slice().sort((a, b) => isHero(b) - isHero(a) || a.w - b.w)[0];
      else t = G.models[+(await ask(`<h3>Venom</h3><p>Choose one enemy wounded by ${esc(nm(v))} but not slain: on a natural 6 it suffers another Wound.</p><div class="btnrow col">${whoBtns(hit)}</div>`, win)).v] || t;
    }
    await rollGate(groups, win, 'Venom', { text: nm(t), need: 6 });
    const r = d6(); groups.push({ label: `Venom: ${nm(t)} (natural 6)`, side: win, dice: [r], ok: r === 6, res: r === 6 ? 'another Wound' : 'shrugs it off' });
    if (r === 6 && !await steadfast(t, 'the Venom', groups)) { notes.push(`Venom: ${nm(t)} suffers another Wound.`); await wound(t, 'rider', v, groups); }
  }
  for (const id of f[lose]) {
    const m = G.models[id]; if (!m.alive || !m.fx.callousRisk) continue;
    await rollGate(groups, m.side, 'Callous Leadership', { text: `${nm(m)} suffers a Wound on a 1` });
    const r = d6(); groups.push({ label: `Callous Leadership: ${nm(m)}`, side: m.side, dice: [r], ok: r !== 1, res: r === 1 ? 'a Wound' : 'spared' });
    if (r === 1) { notes.push(`Callous Leadership: ${nm(m)} lost the Duel and is punished.`); await wound(m, 'rider', null, groups); }
  }
  for (const id of f[lose]) {
    const d = G.models[id]; if (!d.alive || !flag(d, 'cornered') || !trapped.has(d.id)) continue;
    const near = G.models.filter(o => o.alive && o !== d && (touching(o, d) || edge(o, d) <= 1));
    if (!near.length) continue;
    notes.push(`Cornered Beast: ${nm(d)} lashes out – a Strength 4 hit on ${near.length} model${near.length > 1 ? 's' : ''}.`); log(`Cornered Beast: ${nm(d)} lashes out at everything around it.`, d.side);
    for (const o of near) {
      const cav = isCav(o);
      await woundRoll({ src: d, str: 4, tgt: o, groups, noMight: 1, label: `Cornered Beast S4 → ${nm(o)}` });
      if (cav && o.alive && isCav(o)) await woundRoll({ src: d, str: 4, tgt: o, part: 'mount', groups, noMight: 1, label: `Cornered Beast S4 → ${MOUNTS[o.mount.key].naam}` });
    }
  }
  for (const id of f.good.concat(f.evil)) {
    const m = G.models[id]; if (!m.st.murder) continue;
    const n = Math.min(m.st.murder, m.wMax - m.w); m.st.murder = 0;
    if (m.alive && n > 0) { m.w += n; notes.push(`Murderous Power: ${nm(m)} regains ${n} Wound${n > 1 ? 's' : ''}.`); log(`Murderous Power: ${nm(m)} feeds and regains ${n} Wound${n > 1 ? 's' : ''}.`, m.side); }
  }
}
/* The Dragon's Hoard: with 1 gold a model may re-roll one To Wound roll in each fight */
function hoardOnce(D, w) { if (hoardGold(w) < 1) return null; D.hoard = D.hoard || {}; return D.hoard[w.id] = D.hoard[w.id] || { why: 'The Dragon’s Hoard' }; }
/* Animosity (Uglúk's Scouts and Cirith Ungol) and "Looks like meat's back on the menu, boys!": +1 To Wound in Strikes */
function animosity(w, f) {
  if (!f || !['US', 'CU'].includes(armyOf(w))) return 0;
  const eng = f[w.side].map(i => G.models[i]).filter(o => o.alive && o !== w);
  return (kwHas(w, 'Orc') && eng.some(o => kwHas(o, 'Uruk-hai'))) || (kwHas(w, 'Uruk-hai') && eng.some(o => kwHas(o, 'Orc'))) ? 1 : 0;
}
/* Rivals for Power (Cirith Ungol): the rival who has killed more than he has, or null. A slain rival's kills still count */
const RIVALS = { shagrat: 'gorbag', gorbag: 'shagrat' };
const rivalOf = m => armyOf(m) === 'CU' && RIVALS[m.uid] ? G.models.find(o => o.side === m.side && o.uid === RIVALS[m.uid]) || null : null;
const rivalBehind = m => { const o = rivalOf(m); return !!o && m.kills < o.kills; };
/* The Hordes of Mordor (The Black Gate): Mordor Orcs Engaged in a Combat gain +1 To Wound against an outnumbered opponent
   (only the models in base contact count, supporters do not) */
function hordesOfMordor(w, f, win) {
  if (armyOf(w) !== 'BG' || !kwHas(w, 'Mordor Orc') || !f[win].includes(w.id)) return false;
  const n = s => f[s].filter(i => G.models[i].alive).length;
  return n(other(win)) < n(win);
}
/* Ruthless Savagery (Assault on Lothlórien): the Strikes of Orcs and Goblins, those of a Supporting spear included, have +1 To Wound against an
   enemy that is outnumbered in the Combat. Only the models Engaged in it count for the numbers */
const ruthlessSavagery = (w, f, win) => armyOf(w) === 'ASL' && (kwHas(w, 'Orc') || kwHas(w, 'Goblin')) && w.side === win && standingIn(f, other(win)) < standingIn(f, win);
const standingIn = (f, s) => f[s].filter(i => G.models[i].alive).length;
const scoutsMod = (w, f) => animosity(w, f) + (w.fx.meat ? 1 : 0);
/* The Last Alliance: Aiglos, Hadhafang, the Shards of Narsil and the Elven lance (+1 To Wound in Strikes) */
function allianceMod(w, t) {
  const ud = U(w).melee; let k = 0;
  if (ud.aiglos) k++;
  if ((ud.hadhafang || w.gear.hadhafang) && kwHas(t, 'Spirit')) k++;   // Hadhafang (Elrond, or Arwen's option)
  if (ud.heroElves && isMonster(t)) k++; // Hero of the Elves (Glorfindel)
  if (w.shardsHeld) k++;
  if (w.gear.lance && isCav(w) && w.st.charged && !w.st.chargeTerrain) k++; // no lance bonus when it charged within Difficult Terrain
  return k;
}
/* Re-roll natural 1s To Wound: Noldorin Daggers, and Strength of Númenor (supporting or supported by a Rivendell model) */
function allianceRe(w, f) {
  if (U(w).melee.noldorin) return true;
  if (!f || !kwHas(w, 'Númenor') || G.sides[w.side].key !== 'LA') return false;
  const sup = f.sup[w.side].includes(w.id), riv = id => { const o = G.models[id]; return o.alive && o !== w && kwHas(o, 'Rivendell') && touching(o, w); };
  return sup ? f[w.side].some(riv) : f.sup[w.side].some(riv);
}
/* Defensive Stance (Rivendell): Elf Warriors that did not move in the Move Phase re-roll natural 1s To Wound in Strikes */
function stanceRe(w) {
  if (G.sides[w.side].key !== 'RIV' || isHero(w) || !kwHas(w, 'Elf')) return false;
  return !('mvdMove' in w.st ? w.st.mvdMove : w.st.moved);
}
/* Lord of the West: once per fight one failed To Wound roll may be re-rolled */
function lordWest(D, w) { const stoic = (D.stoic || []).includes(w.id); if (!flag(w, 'lordWest') && !stoic) return null; D.lotw = D.lotw || {}; return D.lotw[w.id] = D.lotw[w.id] || { why: stoic ? 'Stoic Fighter' : 'Lord of the West' }; }   // Stoic Fighter (Brand) works the same way
/* Unarmed (-1 To Wound) and Battle Wisdom (+1 To Wound for Lothlórien Warriors near Celeborn) */
function lorienMod(w) {
  let k = U(w).melee.unarmed ? -1 : 0;
  if (!isHero(w) && kwHas(w, 'Lothlórien') && alive(w.side).some(o => flag(o, 'battleWisdom') && edge(o, w) <= 3)) k++;
  return k;
}
async function udunFlames(f, groups, notes) {
  if (!['good', 'evil'].some(s => f[s].some(i => flag(G.models[i], 'udun')))) return;
  for (const s of ['good', 'evil']) for (const id of f[s].concat(f.sup[s])) {
    const t = G.models[id]; if (!t.alive || !t.st.udun) continue; t.st.udun = 0;
    await rollGate(groups, t.side, 'Flame of Udûn', { text: `${nm(t)} is Set Ablaze on a 6` });
    const r = d6(); groups.push({ label: `Flame of Udûn: ${nm(t)}`, side: t.side, dice: [r], ok: r !== 6, res: r === 6 ? 'set Ablaze' : 'unburnt' });
    if (r === 6) { t.ablaze = 1; notes.push(`${nm(t)} is Set Ablaze by the Flame of Udûn.`); log(`${nm(t)} is Set Ablaze by the Flame of Udûn.`, other(t.side)); }
  }
}
async function finalBlows(f, groups, notes) {
  await udunFlames(f, groups, notes);
  for (const side of ['good', 'evil']) for (const id of f[side].concat(f.sup[side])) {
    const h = G.models[id]; if (h.alive || !flag(h, 'finalBlow') || h.st.finalBlow) continue;
    h.st.finalBlow = 1;
    const foes = f[other(side)].concat(f.sup[other(side)]).map(i => G.models[i]).filter(o => o.alive);
    if (!foes.length) continue;
    notes.push(`One Final Blow: ${nm(h)} strikes every enemy in the fight as he falls.`); log(`One Final Blow: ${nm(h)} strikes every enemy in the fight as he falls.`, side);
    for (const t of foes) if (t.alive) await woundRoll({ src: h, str: 4, tgt: t, part: isCav(t) ? easier(4, t) : 'rider', mod: 0, strike: 1, groups, label: `${nm(h)} (One Final Blow) → ${nm(t)}` });
  }
}
async function finishDuel(win, why, notes, groups) {
  if (G.duel) for (const i of G.duel.f.good.concat(G.duel.f.evil)) { const st = G.models[i].st; st.reckless = st.fury = st.furyLow = st.axemen = st.axeLow = st.outnum = 0; st.blades = null; }   // Reckless Fighter and Dwarven Fury last until the Combat is resolved
  const D = G.duel, lose = other(win), hit = D ? D.f[lose].concat(D.f.sup[lose]).map(i => G.models[i]) : [], names = shortNames(hit);
  const fate = m => !m.alive ? '<b class="n">slain</b>' : m.lost && m.wMax > 1 ? `${m.w} Wound${m.w === 1 ? '' : 's'} left` : 'unhurt';
  const html = `<p class="verdict"><b class="${win}">${SIDE[win].naam} wins</b> <small>${esc(why)}</small></p>
    ${hit.length ? `<ul class="outcome">${hit.map(m => `<li><span class="who" data-mid="${m.id}">${esc(names[m.id])}</span> ${fate(m)}</li>`).join('')}</ul>` : ''}
    ${notes.length ? `<ul class="dnotes">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    ${groups.length ? `<details class="dice" open><summary>The dice</summary><div class="fresh">${compact(groups).map(rollHTML).join('')}</div></details>` : ''}`;
  if (['good', 'evil'].some(s => !isAI(s)) && !FAST) renderDuel(html);
  else { await sleep(350); closeDuel(); }
}

/* ---------- Brutal Power Attacks (Rules Manual p.91-92) ---------- */
const BPA_TXT = {
  rend: m => `<b>Rend</b> – ${S(m).a} To Wound rolls against one enemy, using its Strength instead of its Defence.`,
  barge: () => `<b>Barge</b> – every enemy in the fight, supporters too, is pushed back 3″; whoever cannot go the full 3″ is knocked Prone. Then a free move of D3+3″, and it may charge again. The fight ends.`,
  maw: () => `<b>Gaping Maw</b> – instead of Strikes, one enemy on a 25mm base suffers a Wound on a 2+; if it is not prevented the enemy is swallowed whole and the Drake regains a Wound.`,
  momentum: () => `<b>Unstoppable Momentum</b> – instead of Strikes, a Strength 9 hit on every enemy he is Engaged with.`,
  web: () => `<b>Caught in a Web</b> – instead of Strikes, one enemy of the fight suffers a Strength 8 hit and, if it survives, is Paralysed.`,
  roast: () => `<b>Roast ’em Slowly</b> – instead of Strikes, one enemy of the fight is placed beside the Campfire and Set Ablaze.`,
  squash: () => `<b>Squash ’em to Jelly</b> – instead of Strikes, every enemy he is Engaged with suffers a Strength 6 hit and, if it survives, is knocked Prone.`,
  crush: m => `<b>Crushing Strength</b> – one enemy in the fight suffers a Strength 10 hit, and another each time the To Wound roll succeeds, until one fails or it is slain.`,
  hurl: m => `<b>Hurl</b> – throw one weaker enemy D3″ + the Strength difference at another enemy (Intelligence ${S(m).i}+ to choose the target). Two S6 hits on the thrown model, one on the one it lands on. The fight ends.`
};
function whoBtns(list, extra) { return list.map(m => `<button class="who" data-mid="${m.id}" data-v="${m.id}">${esc(nm(m))}${extra ? ' · ' + esc(extra(m)) : ''}</button>`).join(''); }
/* short names for crowded panels, with a letter when several models share one */
function shortNames(list) {
  const base = m => nm(m).split(',')[0], count = {}, seen = {};
  for (const m of list) count[base(m)] = (count[base(m)] || 0) + 1;
  const out = {};
  for (const m of list) { const b = base(m); seen[b] = (seen[b] || 0) + 1; out[m.id] = count[b] > 1 ? `${b} ${String.fromCharCode(64 + seen[b])}` : b; }
  return out;
}
/* the living models a winner may make Strikes against. The Courage of Elfhelm (Fords of Isen): not Théodred within 6" of Elfhelm, if there is another */
function strikable(list) {
  const on = list.filter(x => x.alive), rest = on.filter(t => !(t.uid === 'theodred' && armyOf(t) === 'FI' && alive(t.side).some(o => o.uid === 'elfhelm' && edge(o, t) <= 6)));
  return rest.length ? rest : on;
}
async function askStrikes(list, trapped, autoPick, side) {
  const names = shortNames([...new Set(list.flatMap(r => r.tg.concat([r.m])))]);
  const rows = list.map(({ m, tg, sup }) => { const def = autoPick(tg);
    return `<div class="hrow"><p class="hn"><span class="who" data-mid="${m.id}">${esc(names[m.id])}</span>${sup ? ' <small>supporting</small>' : ''} strikes</p>
      <div class="pills" role="radiogroup" aria-label="Target for ${esc(names[m.id])}">${tg.map(t => `<label class="who" data-mid="${t.id}"><input type="radio" name="s${m.id}" value="${t.id}"${t === def ? ' checked' : ''}><span>${esc(names[t.id])}${trapped.has(t.id) ? ' · ×2' : ''}${t.wMax > 1 ? ` · ${t.w}W` : ''}</span></label>`).join('')}</div></div>`; }).join('');
  const r = await ask(`<h3>Choose your targets</h3><p class="sub">Point at a name to find the model on the table. ×2: Trapped, each Strike makes two To Wound rolls against that model.</p>${rows}<div class="btnrow"><button class="seal" data-v="ok">Roll dice</button></div>`, side);
  const out = {};
  for (const { m } of list) if (r.vals && r.vals['s' + m.id] != null && r.vals['s' + m.id] !== '') out[m.id] = +r.vals['s' + m.id];
  return out;
}
async function askBpa(w, rendable, opts, hurlable, mawable = [], crushable = rendable, webable = [], roastable = webable) {
  const r = await ask(`<h3>${esc(nm(w))} wins</h3><p>Strike as normal, or use a Brutal Power Attack (one per turn)?</p>${opts.map(k => `<p class="muted">${BPA_TXT[k](w)}</p>`).join('')}
    ${f_hcNote(w, opts)}<div class="btnrow"><button class="seal" data-v="s">Strikes</button>${opts.map(k => `<button data-v="${k}">${{ maw: 'Gaping Maw', momentum: 'Unstoppable Momentum', crush: 'Crushing Strength', web: 'Caught in a Web', roast: 'Roast ’em Slowly', squash: 'Squash ’em to Jelly' }[k] || k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>`, w.side);
  if (r.v === 's') return null;
  if (r.v === 'barge' || r.v === 'momentum' || r.v === 'squash') return { k: r.v };
  const pool = (r.v === 'rend' ? rendable : r.v === 'crush' ? crushable : r.v === 'maw' ? mawable : r.v === 'web' ? webable : r.v === 'roast' ? roastable : hurlable).filter(m => m.alive);
  if (pool.length === 1) return { k: r.v, t: pool[0] };
  const q = await ask(`<h3>${{ rend: 'Rend', crush: 'Crushing Strength', maw: 'Gaping Maw', hurl: 'Hurl', web: 'Caught in a Web', roast: 'Roast ’em Slowly' }[r.v]}: which enemy?</h3><p class="muted">${r.v === 'rend' ? 'The To Wound rolls use its Strength.' : r.v === 'crush' ? 'Strength 10 hits until a To Wound roll fails.' : r.v === 'maw' ? 'Only models on a 25mm base can be swallowed.' : r.v === 'roast' ? 'It is placed in base contact with the Campfire and Set Ablaze.' : 'Only models with a lower Strength than ' + esc(nm(w)) + ' can be thrown.'}</p><div class="btnrow col">${whoBtns(pool, m => 'S' + S(m).s + ' · ' + m.w + 'W')}</div>`, w.side);
  return { k: r.v, t: G.models[+q.v] };
}
function f_hcNote(w, opts) { return opts.includes('barge') ? '' : `<p class="muted">${esc(nm(w))} fought a Heroic Combat this turn, so it cannot Barge or Hurl.</p>`; }
async function doRend(w, t, groups) {
  if (!t || !t.alive) return;
  let attacks = S(w).a; if (flag(w, 'monstrousCharge') && w.st.charged) attacks++;
  // Rend (Rules Manual p.91): against a Cavalry model the attacker's player must choose the rider or the Mount. The NPC
  // takes the part with the lower Strength (the easier To Wound); a test that answers 'auto' does the same.
  const npcPart = !isCav(t) ? 'rider' : U(t).stats[3] <= MOUNTS[t.mount.key].s ? 'rider' : 'mount';
  const part = !isCav(t) ? 'rider' : (isAI(w.side) || window.WT_TEST_AIMCAV === 'auto') ? npcPart : await ask(`<h3>Rend: which part?</h3><p class="sub">${esc(nm(w).split(',')[0])} rends ${esc(nm(t).split(',')[0])}: the rider or the ${esc(MOUNTS[t.mount.key].naam)}.</p><div class="btnrow col"><button class="seal" data-v="rider">The rider · Strength ${U(t).stats[3]}</button><button data-v="mount">The ${esc(MOUNTS[t.mount.key].naam)} · Strength ${MOUNTS[t.mount.key].s}</button></div>`, w.side).then(r => r.v);
  log(`${nm(w)} Rends ${nm(t)}.`, w.side);
  for (let i = 0; i < attacks && t.alive && (part === 'rider' || isCav(t)); i++) await woundRoll({ src: w, str: S(w).s, tgt: t, part, useStr: 1, groups, label: `${nm(w)} Rend → ${part === 'mount' ? MOUNTS[t.mount.key].naam : nm(t)}` });
}
/* Crushing Strength (Beorn and Grimbeorn in Bear form): S10 hits until a To Wound roll fails or the model is slain */
async function doCrush(w, t, groups) {
  if (!t || !t.alive) return;
  log(`${nm(w)} uses Crushing Strength on ${nm(t)}.`, w.side);
  let n = 0;
  for (; n < 50 && t.alive; n++) if (!await woundRoll({ src: w, str: 10, tgt: t, part: 'rider', groups, label: `${nm(w)} Crushing Strength S10 → ${nm(t)}` })) break;
}
function pushOut(m, fromX, fromZ, dist) {
  let dx = m.x - fromX, dz = m.z - fromZ, L = Math.hypot(dx, dz); if (L < .01) { dx = 0; dz = 1; L = 1; }
  const base = Math.atan2(dx / L, dz / L); let best = { d: 0, x: m.x, z: m.z };
  for (const da of [0, .3, -.3, .6, -.6, .9, -.9, 1.25, -1.25, 1.57, -1.57, 1.9, -1.9]) {
    const sx = Math.sin(base + da), sz = Math.cos(base + da); let ok = 0;
    for (let s = .1; s <= dist + 1e-6; s += .1) { if (blockedAt(m.x + sx * s, m.z + sz * s, m, 1)) break; ok = s; }
    if (ok > best.d + 1e-6) best = { d: ok, x: m.x + sx * ok, z: m.z + sz * ok };
    if (ok >= dist - .05) break;
  }
  if (best.d < dist - .05) {   // friends in the way may Make Way, up to 3" for a Barge (one of them, or two with Phalanx)
    for (const da of [0, .3, -.3, .6, -.6, .9, -.9, 1.25, -1.25, 1.57, -1.57, 1.9, -1.9]) {
      const x = m.x + Math.sin(base + da) * dist, z = m.z + Math.cos(base + da) * dist;
      if (!clearOfFoes(m, x, z) || !backLineOk(m, m.x, m.z, x, z)) continue;
      const way = inTheWay(m, m.x, m.z, x, z, m.r, null); if (!way.length || !way.every(o => o.side === m.side && canMakeWay(o))) continue;
      if (way.length > 1 && !(way.length === 2 && flag(m, 'phalanx') && !isCav(m) && way.every(o => flag(o, 'phalanx')))) continue;
      const mw = []; for (const o of way) { const sp = makeWaySpot(o, m, x, z, mw, 3); if (!sp) break; mw.push(sp); }
      if (mw.length === way.length) return { d: dist, x, z, mw };
    }
  }
  return best;
}
async function doBarge(w, movers, notes) {
  log(`${nm(w)} Barges into the enemy!`, w.side);
  movers = movers.slice().sort((a, b) => Math.hypot(b.x - w.x, b.z - w.z) - Math.hypot(a.x - w.x, a.z - w.z));
  for (const l of movers) {
    if (!l.alive || flag(l, 'immovable')) continue;   // an Immovable Object (War Beast, Smaug) cannot be Barged (Rules Manual p.98)
    const p = pushOut(l, w.x, w.z, 3), x0 = l.x, z0 = l.z;
    for (const q of p.mw || []) { const o = G.models[q.id], ox = o.x, oz = o.z; o.x = q.x; o.z = q.z; animPath(o, [[ox, oz], [o.x, o.z]]); notes.push(`${nm(o)} Makes Way for ${nm(l)}.`); }
    l.x = p.x; l.z = p.z; animPath(l, [[x0, z0], [l.x, l.z]]);
    if (p.d < 2.95) { if (!l.prone) knockDown(l); notes.push(`${nm(l)} cannot go back the full 3″ (only ${fmt(p.d)}) and is knocked Prone.`); }
  }
  G.ver++;
}
async function doHurl(w, h, lose, notes, groups) {
  await rollGate(groups, w.side, 'Hurl', { text: `${nm(w)} hurls ${nm(h)}` });
  let r = d3();
  const bowl = trollHas(w, 'bowl');   // Bowl them over (The Three Trolls)
  if ((flag(w, 'gauntlets') || bowl) && r === 1) { groups.push({ label: `${bowl ? 'Bowl them over' : 'Metal Gauntlets'}: re-roll the Hurl distance`, side: w.side, dice: [r] }); r = d3(); }
  const dist = r + S(w).s - S(h).s;
  groups.push({ label: `Hurl distance: D3 + ${S(w).s - S(h).s} (Strength difference)`, side: w.side, dice: [r], ok: true, res: fmt(dist) });
  const sup = flag(w, 'intellect'), t2 = sup ? [] : [d6(), d6()], need = S(w).i, pass = sup || t2[0] + t2[1] >= need;
  groups.push({ label: `Intelligence ${nm(w)} ${sup ? '(Superior Intellect)' : need + '+'}`, side: w.side, dice: t2, ok: pass, res: pass ? 'passed: it picks the target' : 'failed: the enemy picks the target' });
  G.hurlT = G.hurlT || [];
  const cands = alive(lose).filter(e => e !== h && !e.traitor && !G.hurlT.includes(e.id) && edge(w, e) <= dist + 1e-6 && canSee(w, e)).sort((a, b) => edge(w, a) - edge(w, b));
  const chooser = pass ? w.side : lose;
  let t = null;
  if (cands.length) {
    if (isAI(chooser)) t = window.AI && AI.hurlTarget ? AI.hurlTarget(w, h, cands, pass) : cands[0];
    else if (cands.length === 1) t = cands[0];
    else {
      tray('Hurl', groups);
      const q = await ask(`<h3>${esc(nm(w))} hurls ${esc(nm(h))}</h3><p>${pass ? `${esc(nm(w))} passed its Intelligence test: choose whom it throws ${esc(nm(h))} at.` : `${esc(nm(w))} failed its Intelligence test: you choose which of your models it lands on.`} (within ${fmt(dist)}, in sight)</p><div class="btnrow col">${whoBtns(cands, e => fmt(edge(w, e)) + (S(e).s <= 5 ? '' : ' · stays standing'))}</div>`, chooser);
      t = G.models[+q.v];
    }
  }
  const x0 = h.x, z0 = h.z;
  const hit2 = async (m, n, label) => {
    for (let i = 0; i < n && m.alive; i++) await woundRoll({ src: w, str: 6, tgt: m, noMight: 1, groups, label: `${label} → ${nm(m)}` });
    if (m.alive && m.mount && isCav(m)) for (let i = 0; i < n && isCav(m); i++) await woundRoll({ src: w, str: 6, tgt: m, part: 'mount', noMight: 1, groups, label: `${label} → ${MOUNTS[m.mount.key].naam}` });
  };
  const flying = async m => { if (!m.alive || !m.mount) return; groups.push({ label: `${nm(m)} is Knocked Flying`, side: m.side, dice: [], ok: false }); m.mount = null; sizeModel(m); refigure(m); m.prone = 1; m.st.knocked = 1; setProne(m); await woundRoll({ str: 3, tgt: m, groups, label: 'Fall S3' }); };
  log(`${nm(w)} hurls ${nm(h)}${t ? ' at ' + nm(t) : ''}!`, w.side);
  if (t) {
    G.hurlT.push(t.id);
    const wasCav = isCav(h);
    await hit2(h, 2, 'Hurled S6');
    if (h.alive && wasCav) await flying(h);
    if (h.alive) {
      const a0 = Math.atan2(w.x - t.x, w.z - t.z); let spot = null;
      for (const R of [0, .15, .4]) { for (const da of [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.45, -2.45, Math.PI]) {
        const rr = t.r + h.r + .02 + R, x = t.x + Math.sin(a0 + da) * rr, z = t.z + Math.cos(a0 + da) * rr;
        if (!blockedAt(x, z, h, 0)) { spot = { x, z }; break; } } if (spot) break; }
      if (!spot) spot = { x: t.x + Math.sin(a0) * (t.r + h.r + .02), z: t.z + Math.cos(a0) * (t.r + h.r + .02) };
      h.x = spot.x; h.z = spot.z; animPath(h, [[x0, z0], [h.x, h.z]]);
      if (!h.prone) { h.prone = 1; setProne(h); }
      notes.push(`${nm(h)} lands next to ${nm(t)} and is Prone.`);
    } else notes.push(`${nm(h)} does not survive the throw.`);
    const tCav = isCav(t);
    if (S(t).s <= 5 && !tCav && !t.prone) { t.prone = 1; setProne(t); notes.push(`${nm(t)} is knocked Prone.`); }
    await hit2(t, 1, 'Struck S6');
    if (t.alive && tCav) await flying(t);
  } else {
    let dx = h.x - w.x, dz = h.z - w.z, L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    let best = null;
    for (let s = .2; s <= dist + 1e-6; s += .2) { const x = h.x + dx * s, z = h.z + dz * s; if (Math.hypot(x - w.x, z - w.z) - w.r - h.r > dist) break; if (!blockedAt(x, z, h, 1)) best = { x, z }; }
    if (best) { h.x = best.x; h.z = best.z; animPath(h, [[x0, z0], [h.x, h.z]]); }
    notes.push(`No enemy within ${fmt(dist)} to aim at: ${nm(h)} is thrown across the field.`);
    const wasCav = isCav(h);
    if (!wasCav && !h.prone) { h.prone = 1; setProne(h); }
    await hit2(h, 2, 'Hurled S6');
    if (h.alive && wasCav) await flying(h);
  }
  G.ver++;
}
function startHcMove(ids, mv, what) { G.hcMove = { ids: ids.slice(), all: ids.slice(), mv: mv || 0, what: what || 'Heroic Combat' }; if (G.hcMove.what !== 'Barge') for (const i of ids) G.models[i].st.hcMoves = (G.models[i].st.hcMoves || 0) + 1; if (!isAI(G.models[ids[0]].side)) { setSelFor(G.models[ids[0]].side, ids[0]); log(mv ? `${nm(G.models[ids[0]])} may move ${mv}″ or charge again – or press Done.` : 'Choose where the Heroic Combat winners go, or press Done.'); } refresh(); }
const hcMv = m => (G.hcMove && G.hcMove.mv) || S(m).mv;
async function hcMoveTo(m, x, z, e) {
  const from0 = [m.x, m.z]; let p = e ? chargeSpot(m, e) : findPath(m, x, z, 'move');
  if (!p || p.err) return flash('Cannot go there' + (p && p.err ? ': ' + p.err : '.'));
  if (p.cost > moveBudget(m) + 1e-6) return flash(`Too far: ${fmt(p.cost)} of ${fmt(moveBudget(m))}.`);
  if (e && !canSee(m, e)) return flash('No line of sight to that enemy.');
  if (!await leaveMoved(m)) return refresh();
  const run = await obstacleTests(m, p.pts, !!e);
  if (run.stop) {
    const last = run.pts[run.pts.length - 1]; m.x = last[0]; m.z = last[1]; G.ver++; animPath(m, run.pts); log(`${nm(m)} moves ${run.why}.`, m.side);
    if (p.tread && p.tread.length) await relentlessHits(m, run.pts, []);
    await afterObstacle(m, run); m.st.hcWalked = (m.st.hcWalked || 0) + pathCost(m, run.pts);
    const foe = landedFoe(m, run); if (foe) { log(`${nm(m)} lands in the Control Zone of ${nm(foe)} and must charge.`, m.side); return hcMoveTo(m, 0, 0, foe); }
    m.st.hcWalked = 0; return hcMoveDone(m);
  }
  const was = m.st.hcWalked || 0; m.st.hcWalked = 0; m.x = e ? p.x : x; m.z = e ? p.z : z; if (e) linkCharge(m, e, p); G.ver++; if (e) noteCharge(m, e);
  if (e && G.hcMove.what === 'Barge') m.st.charged = 1;
  animPath(m, p.pts); goldPickup(m, p.pts); artPickup(m, p.pts); log(`${nm(m)} ${e ? 'charges ' + nm(e) : 'moves'} after the ${G.hcMove.what === 'Barge' ? 'Barge' : 'Heroic Combat'}.`, m.side);
  if (p.tread && p.tread.length) await relentlessHits(m, p.pts, []);
  if (e) await greedTest(m);
  if (e && await elkCharge(m, e, p.also) && G.hcMove) {   // Majestic Steed: the hit slew the enemy, so he goes on with his Move
    m.st.hcWalked = was + p.cost; m.st.rode = 1; G.ver++;
    if (moveBudget(m) > .05) { log(`${nm(m)} rides on: he may still move or charge another enemy (${fmt(moveBudget(m))} left).`, m.side); return afterAction(); }
    m.st.hcWalked = 0;
  }
  if (!e && G.hcMove && G.hcMove.what === 'Heroic Combat') await strafe(m, from0);   // Strafing Attack (Wraiths on Wings)
  await hcMoveDone(m);
}
/* Hunt the Ringbearer (The Black Riders): at the start of the Fight Phase, before all other Heroic Actions, one Ringwraith may declare a Heroic Combat for free, if he
   could Charge the Ringbearer should it succeed. st.bond and st.bondRule carry it on, as for the Royal Bonds: here the one he goes to is an enemy */
const ringbearerOf = s => alive(s).find(m => m.gear.ring && !hiddenM(m));
function huntReach(w, rb, f) {   // as it would be with everyone he fights slain
  const foes = f[other(w.side)].map(i => G.models[i]).filter(o => o.alive), was = G.hcMove; if (foes.includes(rb)) return null;
  foes.forEach(o => { o.alive = 0; }); G.hcMove = { ids: [w.id], all: [w.id], mv: 0, what: 'Heroic Combat' }; G.ver++;
  const s = canSee(w, rb) ? chargeSpot(w, rb) : null, ok = !!s && s.cost <= moveBudget(w) + 1e-6;
  foes.forEach(o => { o.alive = 1; }); G.hcMove = was; G.ver++;
  return ok;
}
async function huntRingbearer(dec) {
  for (const s of ['good', 'evil']) {
    const rb = G.sides[s].key === 'BR' && ringbearerOf(other(s)); if (!rb) continue;
    const at = m => G.fights.find(f => !f.done && f[s].includes(m.id));
    const list = alive(s).filter(w => kwHas(w, 'Ringwraith') && at(w) && canDeclare(w, 'Heroic Combat', 'fight', true) && huntReach(w, rb, at(w))); if (!list.length) continue;
    let w;
    if (isAI(s)) w = list.sort((a, b) => cdist(a, rb) - cdist(b, rb)).find(o => !window.AI || !AI.royalBond || AI.royalBond(o, at(o)));
    else w = G.models[+(await ask(`<h3>Hunt the Ringbearer</h3><p>One Ringwraith may declare a Heroic Combat for free. It is fought before every other Heroic Combat, and if every enemy in it is slain he must Charge ${esc(nm(rb))}. He then declares no other Heroic Action this phase.</p><div class="btnrow col">${list.map(o => `<button data-v="${o.id}">${esc(nm(o))}, against ${esc(at(o)[other(s)].map(i => nm(G.models[i])).join(', '))}</button>`).join('')}<button class="seal" data-v="-1">No one</button></div>`, s)).v];
    if (!w) continue;
    w.st.bond = rb.id; w.st.bondRule = 'Hunt the Ringbearer'; w.st.hunt = 1; dec[w.id] = 'Heroic Combat';
  }
}
async function huntCharge(w, rb) {
  G.hcMove = { ids: [w.id], all: [w.id], mv: 0, what: 'Heroic Combat' };
  const s = canSee(w, rb) ? chargeSpot(w, rb) : null;
  if (!s || s.cost > moveBudget(w) + 1e-6) { G.hcMove = null; log(`${nm(w)} can no longer reach ${nm(rb)}.`, w.side); return false; }
  w.st.hcMoves = (w.st.hcMoves || 0) + 1; await hcMoveTo(w, 0, 0, rb); if (G.hcMove) await endHcMove();
  return true;
}
/* A free Heroic Combat to reach a friend (TTA): "Let him go or I'll have you, Longshanks!" (Sam, for Frodo) "For Théoden!" (Déorwine), Durin's Protector (Mardin) and In Defence of the King (Dwarf Shieldbearer). If the friend is
   Engaged and within 6", and the Hero is in another Combat, he may declare it in his own Combat. If he wins and kills every enemy in it, his Heroic Combat
   Move joins the friend's Combat, or if that is not possible, brings him as close to the friend as possible. */
const JOIN_COMBAT = [
  { uid: 'sam', flag: 'letgo', ward: 'frodo', rule: "Let him go or I'll have you, Longshanks!" },
  { uid: 'deorwine', flag: 'forTheoden', ward: 'theoden', rule: 'For Théoden!' },
  { uid: 'mardin', flag: 'durinsProtector', ward: 'durin', rule: 'Durin’s Protector' },
  { uid: 'dwarf_shieldbearer', flag: 'defenceKing', general: 'Dwarf', rule: 'In Defence of the King' },   // general: the friend is the General, if he is of that people
  { uid: 'bard', flag: 'downHere', wards: ['sigrid', 'tilda'], rule: 'Da! Down Here!' }];   // wards: any one of these friends
/* f.letGoers: the Heroes who go to a friend's Combat after this one; f.letTo: where each of them goes */
function joinAfter(f, m, to, rule) { f.letGo = to; f.letGoers = (f.letGoers || []).concat(m.id); (f.letTo = f.letTo || {})[m.id] = { id: to, rule }; }
/* A Bond Forged in War and The Heirs to the Kingdoms (Defenders of Erebor): while one of the pair would be Trapped, the other, in another Combat, may declare a
   Heroic Combat for free, at any distance. If it succeeds he must Move to join his friend. Asked before all other Heroic Actions; m.st.bond is the friend */
const ROYAL_BONDS = [{ pair: ['dain_king', 'brand'], rule: 'A Bond Forged in War' }, { pair: ['thorin3', 'bard2'], rule: 'The Heirs to the Kingdoms' }];
async function royalBonds(dec) {
  for (const s of ['good', 'evil']) if (G.sides[s].key === 'DE') for (const B of ROYAL_BONDS) for (const [i, uid] of B.pair.entries()) {
    const h = alive(s).find(m => m.uid === uid), ward = alive(s).find(m => m.uid === B.pair[1 - i]); if (!h || !ward) continue;
    const at = m => G.fights.find(f => !f.done && f[s].includes(m.id)), f = at(h), wf = at(ward);
    if (!f || !wf || f === wf || !wouldBeTrapped(ward, wf)) continue;
    h.st.bond = ward.id; h.st.bondRule = B.rule;
    const go = canDeclare(h, 'Heroic Combat', 'fight') && (isAI(s) ? !window.AI || !AI.royalBond || AI.royalBond(h, f)
      : (await ask(`<h3>${esc(B.rule)}</h3><p>${esc(nm(ward))} would be Trapped. ${esc(nm(h))} may declare a Heroic Combat for free. If he wins and every enemy in his Combat is slain, he must Move to join the Combat of ${esc(nm(ward).split(',')[0])}, or as close to him as he can. He then declares no other Heroic Action this phase.</p><div class="btnrow"><button class="seal" data-v="y">Declare it for free</button><button data-v="n">No</button></div>`, s)).v === 'y');
    if (go) { dec[h.id] = 'Heroic Combat'; log(`${B.rule}: ${nm(ward)} would be Trapped, so the Heroic Combat of ${nm(h)} is free.`, s); } else { delete h.st.bond; delete h.st.bondRule; }
  }
}
/* Long-standing Alliance (Defenders of Erebor): a Dale model within 1" of a friendly Erebor model, and the other way round */
const longstanding = m => armyOf(m) === 'DE' && [['Dale', 'Erebor'], ['Erebor', 'Dale']].some(([a, b]) => kwHas(m, a) && alive(m.side).some(o => o !== m && kwHas(o, b) && edge(o, m) <= 1 + 1e-6));
/* Alliance of Men and Dwarves (Erebor & Dale): a Dale model that Strikes in a Combat in which a friendly Erebor model is Engaged, and the other way round.
   The one who Strikes may be Supporting; a friend who only Supports is not Engaged (Rules Manual, spears), so he does not count */
const menAndDwarves = m => {
  if (armyOf(m) !== 'ED' || !G.fights) return false;
  const f = G.fights.find(f => !f.done && (f[m.side].includes(m.id) || f.sup[m.side].includes(m.id))); if (!f) return false;
  return [['Dale', 'Erebor'], ['Erebor', 'Dale']].some(([a, b]) => kwHas(m, a) && f[m.side].some(i => G.models[i].alive && kwHas(G.models[i], b)));
};
/* We stand together (The Battle of Five Armies): a model in a Combat with a friend of another race. Neither of them may be Supporting: a model that Supports is
   not involved in the Combat (Rules Manual p.105) */
const RACES = ['Dwarf', 'Elf', 'Man', 'Hobbit', 'Wizard', 'Eagle', 'Bear', 'Troll'];
const otherRace = (a, b) => { const race = m => RACES.find(r => kwHas(m, r)); return race(a) !== race(b); };
const standTogether = m => {
  if (armyOf(m) !== 'BFA' || !G.fights) return false;
  const f = G.fights.find(f => !f.done && f[m.side].includes(m.id));
  return !!f && f[m.side].some(i => G.models[i].alive && otherRace(G.models[i], m));
};
/* Lord of Dale (Girion): friendly Dale models within 3" of him, himself included */
const girionNear = m => kwHas(m, 'Dale') && alive(m.side).some(o => flag(o, 'girionLord') && (o === m || edge(o, m) <= 3 + 1e-6));
/* whom a model Charged this turn: the enemy it chose and every other it ended in base contact with (Wall of Blades asks) */
function noteCharge(m, e) { m.st.chargedAt = [...new Set((m.st.chargedAt || []).concat(e.id, alive(other(m.side)).filter(o => touching(m, o)).map(o => o.id)))]; }
async function letHimGoDeclare(dec) {
  for (const J of JOIN_COMBAT) for (const sam of alive('good').filter(m => m.uid === J.uid && flag(m, J.flag))) {   // an army may hold more than one Dwarf Shieldbearer
    const f = G.fights.find(x => !x.done && (x.good.includes(sam.id) || x.evil.includes(sam.id)));
    if (!f || sam.fx.transfix || sam.paralysed || dec[sam.id] || f.hc && f.hc.length && f.hc.includes(sam.id)) continue;
    const friends = alive('good').filter(m => (J.general ? m.general && kwHas(m, J.general) : J.wards ? J.wards.includes(m.uid) : m.uid === J.ward) && engaged(m) && edge(m, sam) <= 6 && !f.good.includes(m.id) && !f.evil.includes(m.id));
    let fro = friends[0]; if (!fro) continue;
    if (friends.length > 1 && !isAI('good')) {
      const r = await ask(`<h3>${esc(J.rule)}</h3><p>${esc(nm(sam))} may declare a free Heroic Combat in his own Combat. If he wins it and kills every enemy in it, he makes his Move to join the Combat of the one you choose, or moves as close to her as he can.</p><div class="btnrow col">${friends.map(o => `<button data-v="${o.id}">Declare it, for ${esc(nm(o))}</button>`).join('')}<button class="seal" data-v="n">No</button></div>`, 'good');
      if (r.v === 'n') continue; fro = G.models[+r.v] || fro;
    }
    const use = isAI('good') || friends.length > 1 ? true : (await ask(`<h3>${esc(J.rule)}</h3><p>${esc(nm(sam))} may declare a free Heroic Combat in his own Combat. If he wins it and kills every enemy in it, he makes his Move to join the Combat of ${esc(nm(fro))}, or moves as close to him as he can.</p><div class="btnrow"><button class="seal" data-v="y">Declare it</button><button data-v="n">No</button></div>`, 'good')).v === 'y';
    if (!use) continue;
    f.hc = (f.hc || []).concat(sam.id); joinAfter(f, sam, fro.id, J.rule);
    log(`${nm(sam)} declares a free Heroic Combat: "${J.rule}"`, 'good');
  }
}
/* The place Sam moves to: the first enemy in Frodo's Combat he can charge, else the spot within his Move that is closest to Frodo */
function letGoTarget(sam, fro, fresh) {
  const F = G.fights.find(x => !x.done && (x.good.includes(fro.id) || x.evil.includes(fro.id))), budget = moveBudget(sam) + 1e-6;
  // fresh: the friend has just Charged after a Heroic Combat, and his new Combat has not been paired yet
  if (F || fresh) for (const e of (F ? fightMembers(F)[other(sam.side)] : alive(other(sam.side)).filter(o => touching(o, fro))).slice().sort((a, b) => cdist(a, sam) - cdist(b, sam))) {
    const p = chargeSpot(sam, e);
    if (p && !p.err && p.cost <= budget && canSee(sam, e)) return { e };
  }
  const r = S(sam).mv, here = cdist(sam, fro);
  let best = null, bd = here;
  for (let dx = -r; dx <= r; dx += 1) for (let dz = -r; dz <= r; dz += 1) {
    const x = sam.x + dx, z = sam.z + dz;
    if (Math.hypot(dx, dz) > r) continue;
    const d = Math.hypot(x - fro.x, z - fro.z);
    if (d >= bd) continue;
    const p = findPath(sam, x, z, 'move');
    if (!p || p.err || p.cost > budget) continue;
    best = { x, z }; bd = d;
  }
  return best;
}
async function letHimGo(sam, froId, fresh) {
  const fro = G.models[froId], tgt = letGoTarget(sam, fro, fresh);
  if (!tgt) { log(`${nm(sam)} cannot get closer to ${nm(fro)}.`, sam.side); return false; }
  G.hcMove = { ids: [sam.id], all: [sam.id], mv: 0, what: 'Let him go' }; sam.st.hcMoves = (sam.st.hcMoves || 0) + 1;
  await hcMoveTo(sam, tgt.x, tgt.z, tgt.e ? G.models[tgt.e.id] : null);
  if (G.hcMove) await endHcMove();
  return true;
}
async function hcMoveDone(m) {
  G.hcMove.ids = G.hcMove.ids.filter(i => i !== m.id);
  if (!G.hcMove.ids.length) await endHcMove(); else setSelFor(m.side, G.hcMove.ids[0]);
  afterAction();
}
async function endHcMove() {
  // The King's Protector: Dwalin fought beside Thorin, and now follows him
  const J = G.hcMove && G.hcMove.join;
  if (J) { G.hcMove = null; if (G.models[J.id].alive && G.models[J.to].alive && await letHimGo(G.models[J.id], J.to, 1)) return; }
  const again = G.hcMove && G.hcMove.what === 'Barge' ? G.hcMove.all : [];
  G.hcMove = null;
  repairCombats(again);
  refresh();
}
/* the Combats as the models stand now. Who has fought stays done, except again: after a Barge they fight once more */
function repairCombats(again = []) {
  const doneIds = new Set(G.fights.filter(f => f.done).flatMap(f => f.good.concat(f.evil)).filter(i => !again.includes(i))), prevDone = G.fights.filter(f => f.done);
  const due = G.fights.filter(f => !f.done && f.hc && f.hc.length);
  // who has Supported does not Support again, nor does a model that has fought, unless a Heroic Combat gave it a Move since (Rules Manual p.104)
  const spent = new Set(prevDone.flatMap(f => f.sup.good.concat(f.sup.evil))), n = {};
  for (const f of prevDone) for (const i of f.good.concat(f.evil)) if ((n[i] = (n[i] || 0) + 1) > (G.models[i].st.hcMoves || 0)) spent.add(i);
  pairCombats(spent, doneIds);
  // the Heroic Combats still to be fought stay declared, in the Combat each of their Heroes is in now
  for (const o of due) for (const id of o.hc) {
    const n = G.fights.find(f => f.good.includes(id) || f.evil.includes(id)); if (!n || (n.hc || []).includes(id)) continue;
    n.hc = (n.hc || []).concat(id); if ((o.letGoers || []).includes(id)) { const j = (o.letTo || {})[id]; joinAfter(n, G.models[id], j ? j.id : o.letGo, j && j.rule); }
  }
  for (const f of G.fights) if (f.good.concat(f.evil).every(i => doneIds.has(i))) f.done = 1;
  G.fights = prevDone.concat(G.fights.filter(f => !f.done)).map((f, i) => Object.assign(f, { k: i }));
}
async function nextFight() {
  if (G.hcMove) return endHcMove();
  if (G.fights.some(f => !f.done)) return flash('Resolve all fights first.');
  if (await demolitions() && G.fights.some(f => !f.done)) return refresh();
  await attackProps();
  await strikeCharges();
  await endPhase();
}
/* Morgul Arrows (Azog's Hunters): whoever suffered a Wound from their arrows rolls a D6 in every End Phase; on a 1 he suffers another */
async function morgulArrows() {
  for (const m of alive().filter(o => o.arrow)) {
    if (!m.alive || m.arrow === 'mount' && !isCav(m)) { if (m.arrow === 'mount') m.arrow = 0; continue; }
    const groups = []; await rollGate(groups, m.side, 'Morgul Arrows', { text: `${nm(m)}: on a 1 he suffers a Wound` });
    const r = d6(); groups.push({ label: `Morgul Arrows: ${nm(m)}`, side: m.side, dice: [r], ok: r > 1, res: r > 1 ? 'he bears it' : 'a Wound' });
    if (r === 1) { log(`Morgul Arrows: the old wound of ${nm(m)} opens.`, m.side); await wound(m, m.arrow, null, groups); }
    tray('Morgul Arrows', groups);
  }
}
async function endPhase() {
  G.phase = 'end'; for (const m of G.models) if (m.mad) sane(m); refresh();
  fortify();
  await burnSupplies();
  takeObjectives();
  await burnAblaze();
  await morgulArrows();
  await breakDrums();
  disableEngines();
  removeDwarfMirrors(); removeStashes();
  await mirrorFate();
  willOfEvilEnd();
  saveAtMarkers();
  await greatEyeRing();
  for (const s of ['good', 'evil']) { const left = alive(s); if (left.length === 1 && left[0].ringOn && !flag(left[0], 'notAwoken')) kill(left[0], 'succumbs to the Ring and is lost (My Precious!)'); }
  for (const m of alive().filter(m => m.fx.enrage)) { const groups = []; log(`The rage leaves ${nm(m)}.`, m.side); await wound(m, 'rider', null, groups); tray('Enrage Beast', groups); }
  for (const m of alive()) Object.assign(m.fx, { transfix: 0, hstrike: 0, hstrikeDue: 0, hstrength: 0, hdefence: 0, hresolve: 0, forFrodo: 0, haccuracy: 0, hmarch: 0, hchannel: 0, bladewrath: 0, enrage: 0, enchant: 0, hymn: 0, lay: 0, callous: 0, callousRisk: 0, meat: 0 });
  await paralyseRecover();
  await seizeCommand();
  if (await battleEnds() || (G.maxTurns && G.turn >= G.maxTurns)) return finishGame();
  await newTurn();
}
/* Line of Command (Húrin, Minas Tirith): while Húrin is alive and on the battlefield, the opponent gains no Victory Points for
   wounding or slaying a General with the Gondor keyword */
function lineOfCommand(side) {
  const gen = G.models[G.sides[side].general];
  return !!gen && kwHas(gen, 'Gondor') && alive(side).some(m => m.uid === 'hurin');
}
function prisonerVP(vp, rows) {
  for (const s of ['good', 'evil']) { const n = Math.min(20 - vp[s], alive(s).filter(m => m.prisoner != null).length); if (n > 0) { vp[s] += n; rows[s].push([`${n} prisoner${n > 1 ? 's' : ''} taken`, n]); } }
  // Loot the Bodies (Shank & Wrot): at least one of them has to be alive
  for (const s of ['good', 'evil']) { const n = Math.min(20 - vp[s], 5, alive(s).some(m => flag(m, 'loot')) ? G.sides[s].trinkets || 0 : 0); if (n > 0) { vp[s] += n; rows[s].push([`${n} trinket${n > 1 ? 's' : ''} looted from the bodies`, n]); } }
}
function scoreVP() { return asIfOver(scoreNow); }   // the Markers of slain Nazgûl count as casualties when the battle ends
function scoreNow() {
  const vp = { good: 0, evil: 0 }, rows = { good: [], evil: [] };
  const broken = s => G.sides[s].broken || brokenNow(s);
  const bn = x => alive(x).filter(m => m.gear.banner).length + thorinBanner(x) + fireVP(x) + liveProps().filter(o => o.kind === 'drum' && o.owner === x && drumPlaying(o)).length;
  if (NEWVP[G.scen]) {
    const bnw = x => bn(x) + G.models.filter(m => m.side === x && m.wait && m.gear.banner).length;   // a banner that is still to arrive is not lost
    for (const s of ['good', 'evil']) {
      const e = other(s), gen = G.models[G.sides[e].general], R = scenOf();
      const add = (n, t) => { if (n) { vp[s] += n; rows[s].push([t, n]); } };
      NEWVP[G.scen](s, e, add);
      if (gen && !lineOfCommand(e)) { if (!gen.alive && !gen.reserve) add(R.gen || 3, 'enemy General slain'); else if (gen.lost) add(1, 'enemy General wounded'); }
      if (broken(e)) add(broken(s) ? 1 : R.brk || 3, broken(s) ? 'enemy Broken' : 'enemy Broken, we are not');
      if (R.noBanner && !bnw(e)) add(2, 'enemy has no banner left');
      if (R.banners) { if (bn(s) > bn(e)) add(2, 'more banners than the enemy'); else if (bn(s)) add(1, 'own banner still flying'); }
    }
    goldVP(vp, rows); reclaimVP(vp, rows); spoilsVP(vp, rows); prisonerVP(vp, rows);
    return { vp, rows };
  }
  if (G.scen === 'domination' || G.scen === 'destroy_supplies') {
    for (const s of ['good', 'evil']) {
      const e = other(s), gen = G.models[G.sides[e].general];
      const add = (n, t) => { if (n) { vp[s] += n; rows[s].push([t, n]); } };
      if (G.scen === 'domination') G.obj.forEach((o, i) => { const f = objCount(o, s, 3), x = objCount(o, e, 3), n = objPoints(f, x); add(n, `objective ${i ? i + 1 : '1 (centre)'}: ${f} against ${x}`); });
      else {
        const mine = G.obj.filter(o => o.side === e), burnt = mine.filter(o => o.gone).length, theirs = G.obj.filter(o => o.side === s && o.gone).length;
        add(burnt * 3, `${burnt} enemy Supply Marker${burnt === 1 ? '' : 's'} destroyed`);
        const held = mine.filter(o => !o.gone && objCount(o, s, 3) > objCount(o, e, 3)).length; add(held, 'more models near intact enemy supplies');
        if (burnt > theirs) add(1, 'destroyed more supplies than the enemy');
      }
      const big = G.scen === 'domination' ? 2 : 3;
      if (gen && !lineOfCommand(e)) { if (!gen.alive && !gen.reserve) add(big, 'enemy General slain'); else if (gen.lost) add(1, 'enemy General wounded'); }
      if (broken(e)) add(broken(s) ? 1 : 3, broken(s) ? 'enemy Broken' : 'enemy Broken, we are not');
      if (G.scen === 'destroy_supplies') { if (!bn(e)) add(2, 'enemy has no banner left'); if (bn(s) > bn(e)) add(2, 'more banners than the enemy'); else if (bn(s)) add(1, 'own banner still flying'); }
    }
    goldVP(vp, rows); reclaimVP(vp, rows); spoilsVP(vp, rows); prisonerVP(vp, rows);
    return { vp, rows };
  }
  for (const s of ['good', 'evil']) {
    const e = other(s), gen = G.models[G.sides[e].general];
    const add = (n, t) => { if (n) { vp[s] += n; rows[s].push([t, n]); } };
    if (gen && !lineOfCommand(e)) { if (!gen.alive && !gen.reserve) add(5, 'enemy General slain'); else if (gen.lost && gen.w === 1) add(3, 'enemy General badly wounded'); else if (gen.lost) add(1, 'enemy General wounded'); }
    if (broken(e)) add(broken(s) ? 3 : 5, broken(s) ? 'enemy Broken' : 'enemy Broken, we are not');
    if (!bn(e)) add(2, 'enemy has no banner left');
    if (bn(s) > bn(e)) add(2, 'more banners than the enemy'); else if (bn(s)) add(1, 'own banner still flying');
    if (standing(e) <= G.sides[e].start * .25) add(3, 'enemy reduced to 25%');
    add(Math.min(3, G.models.filter(m => m.side === e && isHero(m) && !m.alive && !m.reserve).length), 'enemy Heroes slain');
  }
  goldVP(vp, rows); reclaimVP(vp, rows); spoilsVP(vp, rows); prisonerVP(vp, rows);
  return { vp, rows };
}
/* ---------- the Book of Battles ---------- */
function recordBattle() {
  if (!window.WTREC || !G || !G.over || G.training || G.lesson || !G.gid) return;
  const bothAI = isAI('good') && isAI('evil');
  if (bothAI) return;
  const mode = NET ? 'online' : (isAI('good') || isAI('evil')) ? 'npc' : 'hotseat';
  const you = NET ? (NET.side || null) : mode === 'npc' ? (isAI('good') ? 'evil' : 'good') : null;
  const side = s => {
    const ms = G.models.filter(m => m.side === s), sd = G.sides[s], gen = G.models[sd.general];
    const top = ms.filter(m => m.kills > 0).sort((a, b) => b.kills - a.kills)[0];
    return { key: sd.key, army: sd.naam, start: sd.start, lost: Math.min(sd.start, casualties(s)), heroesLost: ms.filter(m => isHero(m) && !m.alive && !m.reserve).length,
      general: gen ? nm(gen).split(',')[0] : '', generalSlain: !!(gen && !gen.alive && !gen.reserve), broken: !!sd.broken, top: top ? { name: nm(top), kills: top.kills } : null };
  };
  const res = !G.over.win ? 'draw' : you ? (G.over.win === you ? 'won' : 'lost') : null;
  const mins = G.started ? Math.max(1, Math.round((Date.now() - G.started) / 60000)) : null;
  if (window.WTUSE && !isGuest() && mins) WTUSE.end(mins);
  WTREC.add({ id: G.gid, at: Date.now(), mode, you, res, win: G.over.win || null, scen: G.scen, pts: G.roster && G.roster.limit || 0, turns: G.turn, mins,
    level: mode === 'npc' && window.AI && AI.brain ? AI.brain.level || '' : '', vp: G.over.vp, good: side('good'), evil: side('evil') });
}
function finishGame() {
  emptyBags();
  unholyEnd();
  const { vp, rows } = scoreVP();
  let win = vp.good === vp.evil ? null : vp.good > vp.evil ? 'good' : 'evil';
  if (wipedOut('good')) win = 'evil'; if (wipedOut('evil')) win = 'good';
  G.over = { win, vp, rows, notes: ['good', 'evil'].map(unbrokenWhy).filter(Boolean) }; G.phase = 'over';
  recordBattle(); if (!G.training && !G.lesson) dropSave();
  log(win ? `${SIDE[win].naam} wins the battle, ${vp[win]} to ${vp[other(win)]} Victory Points.` : `A draw: ${vp.good} to ${vp.evil}.`, win || '');
  if (window.AI && !G.lesson && (isAI('good') || isAI('evil'))) AI.endGame(G.over, G.ctrl, G.turn);
  refresh();
  if (G.onOver) { const f = G.onOver; G.onOver = null; f(G.over); }
  else showOver();
}
function showOver() {
  const o = G.over, hs = humanSide();
  const title = !o.win ? 'A draw' : NET ? (o.win === NET.side ? 'Victory!' : 'Your opponent wins') : hs && isAI(other(hs)) ? (o.win === hs ? 'Victory!' : 'The NPC wins') : SIDE[o.win].naam + ' wins the battle';
  ask(`<h3>${esc(title)}</h3><p>${esc(scenOf().name)} ended after turn ${G.turn}.${hs && isAI(other(hs)) ? ' The NPC has learned from this battle.' : ''}</p>
    <div class="cols">${['good', 'evil'].map(s => `<div class="col ${s}"><h4>${SIDE[s].naam}: ${o.vp[s]} points</h4><p>${o.rows[s].map(([t, n]) => `${esc(t)}: ${n}`).join('<br>') || 'no points'}</p></div>`).join('<div class="vs">·</div>')}</div>
    ${(o.notes || []).map(t => `<p class="overnote">${esc(t)}</p>`).join('')}
    ${window.WTREC && WTREC.all().some(b => b.id === G.gid) ? `<p class="sub">Written in the Book of Battles: ${WTREC.all().length} battle${WTREC.all().length > 1 ? 's' : ''} so far.</p>` : ''}
    <div class="btnrow"><button class="seal" data-v="menu">To the menu</button><button data-v="book">The Book of Battles</button><button data-v="stay">Look at the board</button></div>`, 'local').then(r => { if (r.v === 'menu') toMenu(); if (r.v === 'book') { toMenu(); window.showScreen && showScreen('scrRecord'); } });
}

