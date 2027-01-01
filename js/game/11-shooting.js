/* War Table – rules engine, part 11 of 16: the Shoot Phase and breath. The parts share their names and load in this order (index.html). */
/* ---------- shoot phase ---------- */
async function startShootPhase() {
  for (const m of G.models) if (m.st.walked && !m.st.moved) m.st.moved = m.st.walked;
  G.dismount = null; G.phase = 'shoot'; G.cur = null; refresh();
  for (const m of G.models) m.st.mvdMove = !!m.st.moved; // for Defensive Stance: who moved in this Move Phase
  await combatSynergy('shoot');
  const dec = await declareHeroics('shoot');
  for (const [id, h] of Object.entries(dec)) if (h === 'Heroic Accuracy') G.models[id].fx.haccuracy = 1;
  await andFlame();
  for (const m of alive().filter(m => flag(m, 'tentacles'))) { await rollGate(null, m.side, 'Grasping Tentacles', { text: `${nm(m)}: D6 shots` }); m.st.tentN = d6(); tray('Shoot Phase · Grasping Tentacles', [{ label: `${nm(m)}: D6 shots`, side: m.side, dice: [m.st.tentN], ok: true, res: `${m.st.tentN} shot${m.st.tentN > 1 ? 's' : ''}` }]); }
  for (const m of alive().filter(m => flag(m, 'trollChain'))) m.gear.missile = m.st.moved ? 'chain' : 'trollstones';
  // The Old Twirly Whirlies: the Iron Hills Ballista declares a Heroic Shoot every turn, for free
  const twirly = alive().filter(e => e.engine && flag(e, 'twirly') && !engineCanShoot(e) && alive(other(e.side)).some(t => t.on == null && !siegeInfo(e, t).err)).map(e => e.id);
  const queue = await heroicOrder(Object.entries(dec).filter(([, h]) => h === 'Heroic Shoot').map(([id]) => +id).concat(twirly), 'Heroic Shoot');
  G.sh = { sub: queue.length ? 'heroic' : 'normal', queue, hero: null };
  G.active = G.priority;
  if (queue.length) await nextHeroicShooter();
  refresh();
}
/* Heroic Shoot (Rules Manual, Heroic Shoot section): the Hero shoots before everybody else. He may shout Loose!: every friend within 6" may then
   shoot too, in any order and at different targets, but whoever does not cannot shoot later in the phase. */
const looseList = h => alive(h.side).filter(o => o !== h && !o.engine && heroReach(h, o) <= 6 && heroicFor(h, o) && !shootBar(o));
async function nextHeroicShooter() {
  for (;;) {
    if (!G.sh.queue.length) { G.sh.sub = 'normal'; G.sh.hero = null; G.active = G.priority; return; }
    const id = G.sh.queue.shift(), h = G.models[id];
    if (!h.alive || engaged(h) || h.fx.transfix || h.st.knocked) { log(`The Heroic Shoot of ${nm(h)} is lost.`, h.side); continue; }
    G.sh.hero = id; G.active = h.side;
    if (!isAI(h.side)) setSelFor(h.side, id);
    log(`${nm(h)} shoots first thanks to a Heroic Shoot.`, h.side);
    const list = h.ringOn ? [] : looseList(h);   // nobody can heed an Invisible Hero
    let loose = list.length > 0;
    if (loose && isAI(h.side)) loose = window.AI && AI.loose ? AI.loose(h, list) : true;
    else if (loose) loose = (await ask(`<h3>${esc(nm(h).split(',')[0])}: Loose!</h3><p>${list.length} friend${list.length > 1 ? 's' : ''} within 6″ can shoot: ${esc([...new Set(list.map(nm))].join(', '))}. If he shouts Loose!, they shoot now, together with him; whoever does not shoot now cannot shoot later this phase.</p>
      <div class="btnrow"><button class="seal" data-v="y">Loose!</button><button data-v="n">Only he shoots</button></div>`, h.side)).v === 'y';
    if (loose) {
      for (const o of list) { o.st.loosed = id; if (flag(o, 'cunningMind')) await cunningMind(o, 'shoots with a friend’s Heroic Action'); }
      log(`${nm(h)} shouts: Loose! ${list.length} friend${list.length > 1 ? 's' : ''} may shoot with him.`, h.side);
    }
    if (!loose && !h.engine && shootBar(h)) { log(`${nm(h)} has nobody to shoot with him.`, h.side); continue; }
    refresh(); return;
  }
}
/* the Hero and those he called have had their shots */
function endHeroicShoot() {
  const id = G.sh.hero, h = G.models[id]; if (h) h.st.looseDone = 1;
  for (const m of alive()) if (m.st.loosed === id) m.st.looseDone = 1;
}
const shotsAllowed = m => rapidBow(m) ? (m.st.rapidOn ? Math.min(3, (m.st.shots || 0) + 1) : 1) : flag(m, 'orcArchers') ? (m.howdah ? m.howdah.w : 0) : m.gob && isCav(m) ? m.gob.bows : flag(m, 'tentacles') ? (m.st.tentN || 0) : flag(m, 'deadlyShot') ? 3 : flag(m, 'expertShot') ? 2 : rapidBolt(m) ? m.st.rapid || 1 : m.gear.missile === 'sling' && !m.st.moved ? 2 : 1;
/* Rapid Fire (Bard): after a hit with the great bow (st.rapidOn) another shot, within 3" of the initial target (st.rapidAt), three in all */
const rapidBow = m => !!(m.gear.missile === 'greatbow' && flag(m, 'rapidFire'));
const rapidBolt = m => !!(m.gear.missile && MISSILES[m.gear.missile].rapidBolt);   // the Iron Hills Chariot's Bolt Thrower: D6 shots, rolled with the first one
function combatOf(m) { return G.models.filter(o => o.alive && o.side !== m.side && touching(o, m)).map(o => o.id).sort().join(','); }
function canShoot(m) {
  if (G.phase !== 'shoot' || m.side !== G.active || !m.alive) return 'not their turn';
  if (m.engine) return G.sh && G.sh.sub === 'heroic' && G.sh.hero !== m.id && m.st.loosed !== G.sh.hero ? 'only the Hero and those he called shoot now' : engineCanShoot(m);
  if (G.sh && G.sh.sub === 'heroic' && m.id !== G.sh.hero && m.st.loosed !== G.sh.hero) return 'only the Hero and those he called shoot now';
  if (G.scouts && !scoutOK(m)) return 'is not one of the Warg Scouts';
  return shootBar(m);
}
/* a model with two missile weapons may change to the other before he shoots or, for thrown ones, before he charges */
const canSwapMissile = m => !!m.gear.missile2 && m.alive && mine(m.side) && m.side === G.active && !m.st.shots && (G.phase === 'shoot' || (G.phase === 'move' && MISSILES[m.gear.missile].thrown && MISSILES[m.gear.missile2].thrown));
/* why a model cannot shoot in this Shoot Phase, whoever's turn it is */
/* Goblin Projectile: the friendly Goblins the Goblin King can throw: in base contact with him and not in combat */
const goblinAmmo = m => alive(m.side).filter(o => o !== m && kwHas(o, 'Goblin') && o.on == null && !flag(o, 'immobile') && !hiddenM(o) && !engaged(o) && baseTouch(o, m)).sort((a, b) => isHero(a) - isHero(b) || (U(a).pts + (a.gear.twoH || 0)) - (U(b).pts + (b.gear.twoH || 0)));
function shootBar(m) {
  if (m.engine) return 'a Siege Engine';
  if (m.st.looseDone) return 'had his chance with the Heroic Shoot';
  const g = m.gear.missile; if (!g) return 'no missile weapon';
  const W = MISSILES[g];
  if (W.goblinShot && !goblinAmmo(m).length) return 'no free Goblin in base contact to throw';
  if ((m.st.shots || 0) >= shotsAllowed(m)) return 'has already shot';
  if (m.prone) return 'is Prone';
  if (m.fx.transfix || m.st.knocked) return 'cannot shoot';
  if (m.st.visage) return 'failed to charge a Visage of Terror';
  if (m.paralysed) return 'is Paralysed';
  const hunt = !!(m.gob && isCav(m)) || !!flag(m, 'orcArchers');   // On the Hunt; the Great Beast's Orc Archers
  if (m.on != null && G.models[m.on] && G.models[m.on].cmd === m.id) return 'commands the War Beast (a Commander never shoots)';
  if (m.on != null && G.models[m.on] && G.models[m.on].st.stampeded) return 'its War Beast stampeded this turn';
  if (m.st.rappelled) return 'climbed down from the Howdah this turn';
  if (engaged(m) && !flag(m, 'deadlyShot') && !flag(m, 'tentacles') && !hunt && !carriesCatapult(m) && !rapidBolt(m)) return 'is in combat';
  if (m.st.jumped) return 'jumped a wall';
  if (W.stones && m.st.moved) return 'stones only after standing still';
  if (W.still && m.st.moved) return 'a crossbow cannot shoot after moving';
  if ((W.bow || W.sling) && !hunt && !W.rapidBolt && m.st.moved > S(m).mv / 2 + 1e-6) return 'moved more than half';
  if (flag(m, 'orcArchers') && m.st.stampeded) return 'the Great Beast stampeded this turn';
  return '';
}
function shotInfo(m, e) {
  if (m.engine || carriesCatapult(m)) return siegeInfo(m, e);
  const W = MISSILES[m.gear.missile], l = los(m, e), r = edge(m, e);
  let err = outOfReach(e) ? `${nm(e)} cannot be shot at while the enemy controls him (Shattered Spirit)` : kin(m, e) ? `${nm(e.traitor ? e : m)} is taken for a friend (A Traitor Within)` : ownFriend(m.side, e) ? `${nm(e)} is still a friend (Broken Mind)` : '';
  const eng = engaged(e) && (!touching(m, e) || (W.rapidBolt && alive(m.side).some(o => o !== m && touching(o, e))));   // the Chariot may shoot at what it fights, but not when a friend fights it too
  if (err) ;
  else if (r > W.r) err = `out of range (${W.r}″)`;
  else if (!U(m).engine && tooDark(m, e)) err = 'too dark: more than 12″ away';
  else if (!l.vis) err = 'no line of sight';
  else if (W.web && e.engine) err = 'webs do nothing to a Siege Engine';
  else if (W.rapidBolt && !inArc(m, e, 45)) err = 'more than 45° to its left or right';
  else if (W.s <= 6 && !W.siege && twirls().length && twirlCross(m, e)) err = 'The Old Twirly Whirlies are in the air there';
  else if (eng && m.side === 'good' && !flag(m, 'pinpoint') && !flag(e, 'colossal')) err = 'Good never shoots into a fight';
  else if (rapidBow(m) && m.st.rapidAt != null && e.id !== m.st.rapidAt && edge(e, G.models[m.st.rapidAt]) > 3 + 1e-6) err = `Rapid Fire: more than 3″ from ${nm(G.models[m.st.rapidAt])}, his first target`;
  else if (eng && flag(m, 'pinpoint') && (m.st.shots || 0) > 0) err = 'Pinpoint Shot must be his only shot this phase';
  const dx = e.x - m.x, dz = e.z - m.z, L2 = dx * dx + dz * dz;
  // Shooting into a Combat (Rules Manual p.26): no In The Way Test for any model in the same Combat as the target
  // (the special Combat In The Way Test decides who is hit instead)
  const combat = new Set();
  if (eng) { combat.add(e.id); for (const o of alive()) if (o !== e && touching(o, e)) combat.add(o.id); for (const o of alive()) if (!combat.has(o.id) && [...combat].some(id => touching(o, G.models[id]))) combat.add(o.id); }
  // a model is In The Way when its base cuts into the corridor between the shooter and the target
  const L = Math.sqrt(L2) || 1;
  const inway = alive().filter(o => o !== m && o !== e && o.on == null && !(e.on === o.id)).map(o => { const t = ((o.x - m.x) * dx + (o.z - m.z) * dz) / L2; return { o, t, d: Math.hypot(o.x - (m.x + dx * t), o.z - (m.z + dz * t)) }; })
    .filter(q => q.t * L > m.r && (1 - q.t) * L > e.r * .5 && q.t < 1 && q.d < q.o.r + (m.r * (1 - q.t) + e.r * q.t))
    .filter(q => !(q.o.side === m.side && touching(q.o, m) && q.o.r <= m.r && !engaged(q.o)))
    .filter(q => !(eng && combat.has(q.o.id)))
    .filter(q => !(W.rapidBolt && touching(q.o, m) && q.o.side !== m.side))   // no In The Way Tests for models it is in Combat with
    .filter(q => !flag(e, 'largeTarget') || isMonster(q.o) || q.o.engine)   // Large Target: only Monsters, Siege Engines and War Beasts can be In The Way
    .sort((a, b) => a.t - b.t).map(q => q.o);
  if (!err && m.side === 'good' && inway.some(o => armySide(o) === 'good' || G.models.some(f => f.alive && f.side === 'good' && touching(f, o)))) err = 'a friend is in the way';
  if (!err && inway.some(o => o.traitor && o.side !== m.side)) err = 'Gríma, whom they take for a friend, is in the way';
  // every obstruction in the order the shot meets them, closest to the shooter first (Rules Manual p.22)
  const order = [...l.pieces.map(p => ({ p, d: p.d })), ...inway.map(o => ({ o, d: Math.hypot(o.x - m.x, o.z - m.z) }))].sort((a, b) => a.d - b.d);
  return { err, r, l, inway, eng, order, combat };
}
/* Pinpoint Accuracy (Elfhelm): with his throwing spears no -1 for Moving, and he re-rolls failed To Hit, In The Way and To Wound rolls */
const pinSpears = m => !!flag(m, 'pinpointSpears') && m.gear.missile === 'tspear';
function shootNeed(m, e) {
  if (carriesCatapult(m)) return { need: S(m).sh + (inArc(m, e) ? 0 : 1) + (warded(e, m.side) ? 1 : 0) + mirrorGlare(e, m.side), only6: m.st.moved > 0 || tooDark(m, e), movePen: false };
  let need = m.engine && engOf(m).rapid ? crewShoot(m, siegeFiring(m)) : flag(m, 'orcArchers') && m.howdah ? m.howdah.sh : S(m).sh;
  const movePen = m.st.moved > 0 && !rapidBolt(m) && !pinSpears(m) && !flag(m, 'swiftShot') && !(flag(m, 'deadlyShot') && !isCav(m)) && !flag(m, 'tentacles') && !flag(m, 'orcArchers');
  if (movePen) need++;
  if (e.gear.cloak && !isCav(e)) need++;
  if (warded(e, m.side)) need++;   // Protection of the Valar
  need += mirrorGlare(e, m.side);   // Dwarven Mirrors (Khazad-dûm)
  if (flag(e, 'shadow') && !G.sides[e.side].flameUsed) need = Math.max(need, 5);
  const only6 = (m.engine && tooDark(m, e)) || flag(e, 'cloudOfBirds') || alive(e.side).some(o => o.fx.pall && edge(o, e) <= 6) || G.powers.some(p => p.key === 'blinding' && G.models[p.caster].side !== m.side && G.models[p.caster].alive && edge(G.models[p.caster], e) <= 6);
  return { need, only6, movePen };
}
/* Smoke Bombs (Dalamyr, Tabletop Admiral): a model hit but not slain must expend a Will Point, or else suffer Transfix and have its Fight
   halved until the End Phase of the turn. The model's controlling player chooses; the NPC spends a Will Point when it has one. */
async function smokeBombed(t) {
  if (!t.alive || await steadfast(t, 'the Smoke Bombs')) return;
  let willPaid;
  if (isAI(t.side)) willPaid = t.W > 0;
  else willPaid = (await ask(`<h3>Smoke Bombs</h3><p>${esc(nm(t))} is hit but not slain: expend a Will Point, or be Transfixed and have his Fight halved until the End Phase.</p><div class="btnrow">${t.W > 0 ? '<button data-v="w">Expend a Will Point</button>' : ''}<button data-v="t">Transfixed, Fight halved</button></div>`, t.side)).v === 'w' && t.W > 0;
  if (willPaid) { spendWill(t, 1); log(`${nm(t)} expends a Will Point against the Smoke Bombs.`, t.side); }
  else { t.fx.transfix = 1; t.fx.smoked = 1; if (G.cur === t.id) G.cur = null; log(`${nm(t)} is Transfixed by the Smoke Bombs, and his Fight is halved until the End Phase.`, t.side); }
  G.ver++;
}
/* Spider Webs (Mirkwood Giant Spider): no To Wound roll. The model hit is Paralysed, rider and Mount together; a Hero may spend a Fate Point to avoid it.
   A human player is asked, the NPC always spends it, as with any other Fate Point */
async function webHit(t, groups) {
  if (!t.alive || t.paralysed) return;
  if (isHero(t) && fateOf(t) > 0) {
    const pay = isAI(t.side) || window.WT_TEST_FATE === 'auto' || (await ask(`<h3>Caught in the webs</h3><p>${esc(nm(t))} is hit by spider webs and will be Paralysed. Spend a Fate Point (${fateOf(t)} left) to avoid it? There is no roll.</p><div class="btnrow"><button class="seal" data-v="y">Spend a Fate Point</button><button data-v="n">Be Paralysed</button></div>`, t.side)).v === 'y';
    if (pay) { spendFate(t); groups.push({ label: `${nm(t)} spends a Fate Point`, side: t.side, dice: [], ok: true, res: 'the webs have no effect' }); log(`${nm(t)} spends a Fate Point and tears free of the webs.`, t.side); G.ver++; return; }
  }
  if (await steadfast(t, 'the webs', groups)) return;
  groups.push({ label: `Spider webs: ${nm(t)}`, side: t.side, dice: [], ok: false, res: 'Paralysed' });
  paralyse(t);
}
async function doShoot(m, e, opt = {}) {
  if ((m.engine && !engOf(m).rapid) || carriesCatapult(m)) return doSiegeShot(m, e);
  const why = opt.charge ? '' : canShoot(m); if (why) return flash(`${nm(m)}: ${why}.`);
  const info = shotInfo(m, e); if (info.err) return flash('Cannot shoot: ' + info.err);
  busy = true;
  // a War Beast with a Howdah: the shooter picks the Beast or its Howdah before rolling
  const aim = e.howdah && e.howdah.w > 0 ? await aimHowdah(m, e) : 'rider';
  const cavAim = isCav(e) && !e.engine && (flag(m, 'sharpshooter') || m.fx.haccuracy) ? await aimCav(m, e) : null;
  const W = MISSILES[m.gear.missile], groups = [];
  // a Bolt Thrower: its crew fire it, it keeps its facing, and its Siege Veteran may use his Might To Hit and To Wound (Rules Manual, Siege Veteran)
  const crew = m.engine ? siegeFiring(m) : [], by = m.engine ? vetOf(m, crew) || m : m;
  { const q = shootNeed(m, e); await rollGate(groups, m.side, `${nm(m)} shoots`, { text: `at ${nm(e)}${q.movePen ? ', after moving' : ''}`, need: q.only6 ? 6 : Math.min(6, q.need) }); }
  if ((m.engine || rapidBolt(m)) && !m.st.rapid) rapidShots(m, groups);
  scoutUse(m); m.st.shots = (m.st.shots || 0) + 1; m.st.shot = 1; for (const c of crew) c.st.shot = 1;
  if (!m.engine && !rapidBolt(m)) { m.rot = Math.atan2(e.x - m.x, e.z - m.z); snapRot(m); }
  const { need, only6, movePen } = shootNeed(m, e);
  if (W.goblinShot) {
    const pool = goblinAmmo(m).filter(o => o !== e); let g = pool[0];
    if (pool.length > 1 && !isAI(m.side) && pool.some(o => o.uid !== g.uid || !!o.gear.twoH !== !!g.gear.twoH)) g = G.models[+(await ask(`<h3>Goblin Projectile</h3><p>Which Goblin does the Goblin King throw?</p><div class="btnrow col">${whoBtns(pool)}</div>`, m.side)).v] || g;
    if (g) kill(g, 'is thrown at the enemy by the Goblin King');
  }
  if (W.breath) fireFx(m, e); else arrowFx(m, e);
  let h = d6();
  if (W.shieldThrow && h < need && h < 6 && !only6) { groups.push({ label: `Shield Throw: ${nm(m)} re-rolls the To Hit roll`, side: m.side, dice: [h] }); h = d6(); }
  if (h === 1 && G.sides[m.side].key === 'LL' && kwHas(m, 'Lothlórien') && los(e, m).stalk) { groups.push({ label: `${nm(m)} shoots from hiding: re-roll the 1`, side: m.side, dice: [1] }); h = d6(); }
  if (h === 1 && archersThisWay(m)) { groups.push({ label: `Archers, this way!: ${nm(m)} re-rolls the 1`, side: m.side, dice: [1] }); h = d6(); }
  if (pinSpears(m) && h < 6 && (only6 || h < need)) { groups.push({ label: `Pinpoint Accuracy: ${nm(m)} re-rolls the miss`, side: m.side, dice: [h] }); h = d6(); }
  if (gifted(m, 'legolas') && h < 6 && (only6 || h < need) && nearLorien(m)) { groups.push({ label: `Bow of the Galadhrim: ${nm(m)} re-rolls the miss`, side: m.side, dice: [h] }); h = d6(); }
  // “Tangado haid, leithio i philinn!” (Lindon): a Warrior within 3" of a friendly Hero that did not move re-rolls a failed To Hit roll
  if (h < 6 && (only6 || h < need) && G.sides[m.side].key === 'LIN' && !isHero(m) && !m.st.moved && alive(m.side).some(o => o !== m && isHero(o) && edge(o, m) <= 3)) { groups.push({ label: `${nm(m)}: “Tangado haid!” – re-roll the miss`, side: m.side, dice: [h] }); h = d6(); }
  if (h < 6 && (only6 || h < need) && dragonBane(m, e)) { groups.push({ label: `Bring down the Dragon: ${nm(m)} re-rolls the miss`, side: m.side, dice: [h] }); h = d6(); }
  const nat = h;
  if (!only6 && h < need && h < 6) h = await askMight(by, h, Math.min(6, need), 'To Hit roll');
  const hit = nat === 6 || (!only6 && h >= need);
  if (rapidBow(m)) { if (m.st.rapidAt == null) m.st.rapidAt = e.id; m.st.rapidOn = hit ? 1 : 0; if (hit && m.st.shots < 3) log(`Rapid Fire: ${nm(m)} hits and may shoot again, within 3″ of ${nm(G.models[m.st.rapidAt])}.`, m.side); }
  // Smoke Bombs: a natural 1 To Hit means Dalamyr's supply has run out for the rest of the game
  if (W.smoke && nat === 1) { m.gear.missile = m.gear.missile2 || null; delete m.gear.missile2; m.smokeOut = 1; log(`${nm(m)} rolls a 1 with the Smoke Bombs: his supply has run out.`, m.side); }
  groups.push({ label: `${nm(m)} shoots (${only6 ? '6 only' : need + '+'})${movePen ? ' after moving' : m.engine && m.st.rotated ? ' after turning' : ''}${m.engine || rapidBolt(m) ? `, shot ${m.st.shots} of ${m.st.rapid}` : ''}`, side: m.side, dice: [h], ...raised(nat, h), ok: hit, res: hit ? 'hit' : 'miss' });
  let tgt = hit && !(W.s > 6 && await twirlRoll(m, e, groups)) ? e : null;
  const wayNeed = flag(m, 'masterArcher') ? 2 : 4;   // Master Archer (King's Huntsman): only a natural 1 fails an In The Way Test
  const accurate = m.fx.haccuracy || pinSpears(m) || !m.engine && alive(m.side).some(o => o.fx.haccuracy && edge(o, m) <= 6 && !snubs(o, m));
  const pin = info.eng && flag(m, 'pinpoint'), pointBlank = touching(m, e) && flag(m, 'deadlyShot');
  if (pin) { m.st.shots = shotsAllowed(m); groups.push({ label: 'Pinpoint Shot: no In The Way rolls, uses all his shots', side: m.side, dice: [] }); }
  const dead = hit && nat === 6 && !!flag(m, 'deadeye');   // Deadeye (Ori): no In The Way Tests, no To Wound roll, a single Wound
  if (dead) groups.push({ label: 'Deadeye: a natural 6, no In The Way Tests', side: m.side, dice: [] });
  const noWay = W.tentacles || dead;
  const wayRoll = async () => { let r = d6(); if (r < wayNeed && accurate) r = d6(); const was = r; if (r < wayNeed) r = await askMight(m, r, wayNeed, 'In The Way Test'); return { r, was, txt: `rolled ${was}${r > was ? `, +${r - was} Might` : ''}` }; };
  // the obstructions are tested one at a time, closest to the shooter first; the first one the shot hits ends it
  if (tgt && !pin && !noWay) for (const s of info.order) {
    if (s.o) {
      const o = s.o;
      if (pointBlank) continue;
      const { r, was, txt } = await wayRoll();
      const ok = r >= wayNeed; groups.push({ label: `In The Way: ${nm(o)}`, side: m.side, dice: [r], ...raised(was, r), ok, res: ok ? 'past it' : 'hit' });
      log(`In The Way: the shot ${ok ? 'passes' : 'hits'} ${nm(o)} (${txt}).`, m.side);
      if (!ok) { tgt = o; break; }
    } else {
      const p = s.p;
      const { r, was, txt } = await wayRoll();
      const ok = r >= wayNeed; groups.push({ label: `In The Way: ${p.label}`, side: m.side, dice: [r], ...raised(was, r), ok, res: ok ? 'past it' : 'blocked' });
      if (!ok) { tgt = null; log(`In The Way: ${nm(m)}'s shot strikes the ${p.label} (${txt}).`, m.side); break; }
      log(`In The Way: the shot passes the ${p.label} (${txt}).`, m.side);
    }
  }
  if (tgt && !pin && !dead && e.on != null) { const b = G.models[e.on]; if (b && b.alive && b.howdah && b.howdah.w > 0) {
    const { r, was, txt } = await wayRoll();
    const ok = r >= wayNeed; groups.push({ label: `In The Way: the Howdah`, side: m.side, dice: [r], ...raised(was, r), ok, res: ok ? 'past it' : 'the Howdah' });
    if (!ok) { tgt = b; opt = Object.assign({}, opt, { howdah: 1 }); log(`In The Way: the shot strikes the Howdah of ${nm(b)} (${txt}).`, m.side); }
  } }
  if (tgt && tgt === e && info.eng && !pin && flag(e, 'colossal')) groups.push({ label: `Colossal Frame: no roll for the models fighting ${nm(e)}`, side: m.side, dice: [] });
  if (tgt && tgt === e && info.eng && !pin && !flag(e, 'colossal')) {
    const r = d6(), ok = r >= 4; groups.push({ label: 'Shot into a fight', side: m.side, dice: [r], ok, res: ok ? 'the target' : 'a friend' });
    if (!ok) { /* any friend of the shooter in the Combat, closest first (Rules Manual p.26) */ const fr = G.models.filter(o => o.alive && o.side === m.side && o !== m && info.combat.has(o.id) && los(m, o).vis > 0).sort((a, b) => cdist(a, m) - cdist(b, m))[0]; if (fr) tgt = fr; }
  }
  if (tgt && W.web) { log(`${nm(m)} hits ${nm(tgt)}${tgt !== e ? ' (in the way)' : ''} with its webs.`, m.side); if (!tgt.engine && !opt.howdah) await webHit(tgt, groups); tgt = null; }
  if (tgt) {
    let part = 'rider';
    if (opt.howdah) part = 'howdah';
    else if (tgt === e && aim === 'howdah' && tgt.howdah.w > 0) part = 'howdah';
    if (part === 'howdah') { await woundRoll({ src: by, str: W.s, tgt, part, shot: 1, groups, label: `Wound S${W.s} → the Howdah (D${tgt.howdah.d})` }); tgt = null; }
  }
  if (tgt) {
    let part = 'rider';
    if (isCav(tgt)) {
      if (flag(m, 'sharpshooter') || m.fx.haccuracy) part = cavAim || easier(W.s, tgt);
      else { const n = MOUNTS[tgt.mount.key].monster ? 5 : 4; let r = d6(); if (r < n && accurate) r = d6();   // Heroic Accuracy / Take Aim: re-roll a failed test here too (Rules Manual p.67, p.82)
        groups.push({ label: `Rider or Mount? (${n}+ rider${n > 4 ? ', Monster mount' : ''})`, side: m.side, dice: [r], ok: r >= n, res: r >= n ? 'rider' : 'mount' }); part = r >= n ? 'rider' : 'mount'; }
    }
    if (part === 'rider' && passOn(tgt)) { const r = d6(); if (r <= 3) part = 'pass'; groups.push({ label: `Rider or Passenger? (1-3 ${UNITS[tgt.pass.uid].name.split(' ')[0]})`, side: m.side, dice: [r], ok: true, res: part === 'pass' ? 'the Passenger' : 'the rider' }); }
    const partTxt = part === 'pass' ? ` – the shot hits ${UNITS[tgt.pass.uid].name}` : isCav(tgt) ? (part === 'mount' ? ` – the shot hits his ${MOUNTS[tgt.mount.key].naam}` : ' – the shot hits the rider') : '';
    let mod = 0;
    if (flag(m, 'countLegolas') && alive('good').some(o => o.uid === 'gimli') && m.kills < (G.models.find(o => o.uid === 'gimli') || { kills: 0 }).kills) mod++;
    log(`${nm(m)} hits ${nm(tgt)}${tgt !== e ? ' (in the way)' : ''}${partTxt}.`, m.side);
    if (dead) { groups.push({ label: `Deadeye: ${nm(tgt)} suffers a Wound`, side: m.side, dice: [], ok: true, res: 'wound' }); await wound(tgt, part, m, groups); }
    else if (W.breath) await breathFire(m, tgt, part, W, groups);
    else {
      const mult = flag(tgt, 'missingScale') && tgt === e && nat === 6 ? W.s : 0;
      if (mult) groups.push({ label: `Missing Scale: a natural 6 on the shot at ${nm(tgt)}`, side: m.side, dice: [] });
      await woundRoll({ src: by, str: W.s, tgt, part, mod, mult, shot: 1, natReroll: !!(U(m).melee.noldorin && W.thrown), failReroll: pinSpears(m) || !!W.reWound || !!flag(m, 'baneKings'), groups, label: `Wound S${W.s} → ${part === 'pass' && tgt.pass ? UNITS[tgt.pass.uid].name : part === 'mount' ? MOUNTS[tgt.mount.key].naam : nm(tgt)}` });
      if (W.smoke && tgt && tgt.alive) await smokeBombed(tgt);
    }
    if (W.goblinShot && tgt.alive && !tgt.engine && !tgt.prone) { await knockOver(tgt, groups, m); if (tgt.prone) { groups.push({ label: `${nm(tgt)} is knocked Prone by the Goblin`, side: m.side, dice: [] }); log(`${nm(tgt)} is knocked Prone by the Goblin.`, m.side); } }
    if (W.drag && tgt.alive && !(W.fire && flag(tgt, 'fireImmune'))) dragTo(tgt, m);
    if (W.shieldThrow && tgt.alive && !tgt.prone && !isCav(tgt) && U(tgt).base === 25) { knockDown(tgt); groups.push({ label: `${nm(tgt)} is knocked Prone by the shield`, side: m.side, dice: [] }); log(`${nm(tgt)} is knocked Prone by the shield.`, m.side); }
    // Master Archer: a slain enemy Hero or Monster restores his Might
    if (flag(m, 'masterArcher') && !tgt.alive && tgt.side !== m.side && (isHero(tgt) || isMonster(tgt))) { m.M = Math.max(m.M, U(m).mwf[0]); log(`Master Archer: ${nm(m)} regains his Might.`, m.side); }
  } else if (!hit) log(`${nm(m)} misses.`, m.side);
  if (W.shieldThrow) { m.gear.shield = 0; m.gear.shieldThrown = 1; m.gear.missile = m.gear.missileKeep; delete m.gear.missileKeep; refigure(m); log(`${nm(m)} has thrown his shield (his Defence stays the same).`, m.side); }
  tray(opt.charge ? 'Thrown before the charge' : 'Shooting', groups);
  busy = false; if (!opt.charge) afterAction();
  return true;
}
/* Breathe Fire. A Dragon: the model hit suffers a S10 hit that slays with any Wound it does not prevent, and every other model
   within 2" of it is Set Ablaze. Smaug: the model hit and every model within 2" of it suffer that hit, and those not slain are Set Ablaze. */
async function breathFire(m, t, part, W, groups) {
  const around = G.models.filter(o => o.alive && o !== t && edge(o, t) <= 2 + 1e-6);
  const burn = (o, why) => { if (!o.alive) return; if (flag(o, 'fireImmune')) { groups.push({ label: `${nm(o)}: immune to fire`, side: o.side, dice: [] }); return; } if (!o.ablaze) { o.ablaze = 1; log(`${nm(o)} is Set Ablaze${why}.`, m.side); } };
  const hit10 = async (o, p) => {
    if (flag(o, 'fireImmune')) { groups.push({ label: `${nm(o)}: immune to fire`, side: o.side, dice: [] }); return; }
    await woundRoll({ src: m, str: 10, tgt: o, part: p, night: o === t ? 1 : 0, slay: 1, groups, label: `Breathe Fire S10 → ${p === 'mount' ? MOUNTS[o.mount.key].naam : nm(o)}` });
  };
  if (W.breath === 'smaug') {
    await hit10(t, part); if (t.alive) burn(t, '');
    for (const o of around) { if (!o.alive) continue; const cav = isCav(o); await hit10(o, 'rider'); if (cav && o.alive && isCav(o) && !flag(o, 'fireImmune')) await hit10(o, 'mount'); burn(o, ''); }
  } else {
    await hit10(t, part);
    for (const o of around) burn(o, ' by the dragon-fire');
  }
  G.ver++;
}
function fireFx(a, b) {
  if (FAST) return;
  WTSND.fire();
  const p0 = eyeOf(a), p1 = new V(b.x, heightAt(b.x, b.z) + b.height * .5, b.z), mat = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending });
  const balls = Array.from({ length: 9 }, (_, i) => { const g = new THREE.Mesh(new THREE.SphereGeometry(.18 + i * .05, 8, 6), mat); scene.add(g); return g; });
  tween(520, k => balls.forEach((g, i) => { const t = Math.max(0, Math.min(1, k * 1.6 - i * .07)); g.position.lerpVectors(p0, p1, t); g.scale.setScalar(.4 + t); }), () => { for (const g of balls) { scene.remove(g); g.geometry.dispose(); } mat.dispose(); });
}
function easier(str, t) { const a = woundNeed(str, partD(t, 'rider')), b = woundNeed(str, MOUNTS[t.mount.key].d); const sc = n => n ? n[0] * 10 + (n[1] || 0) : 99; const c = passOn(t) ? sc(woundNeed(str, partD(t, 'pass'))) : 99; return c < sc(a) && c < sc(b) ? 'pass' : sc(b) < sc(a) ? 'mount' : 'rider'; }
function arrowFx(a, b) {
  if (FAST) return;
  WTSND.shot(a);
  const p0 = eyeOf(a), p1 = new V(b.x, heightAt(b.x, b.z) + b.height * .6, b.z);
  const g = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .6, 4), new THREE.MeshBasicMaterial({ color: 0x3b2a1a }));
  g.quaternion.setFromUnitVectors(new V(0, 1, 0), p1.clone().sub(p0).normalize()); scene.add(g);
  tween(380, k => { g.position.lerpVectors(p0, p1, k); g.position.y += Math.sin(k * Math.PI) * .8; }, () => { scene.remove(g); g.geometry.dispose(); });
}
async function nextShoot() {
  if (G.scouts) return scoutsDone();
  if (G.sh && G.sh.sub === 'heroic') { endHeroicShoot(); await nextHeroicShooter(); return refresh(); }
  if (G.active === G.priority) { G.active = other(G.priority); return refresh(); }
  await startFightPhase();
}

