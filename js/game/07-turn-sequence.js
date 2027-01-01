/* War Table – rules engine, part 7 of 16: the turn, heroic actions and the start of each phase. The parts share their names and load in this order (index.html). */
/* ================= Turn sequence ================= */
/* free Might and Will at the start of a turn: Mighty Hero, Staff of Power, the Lady and Lord of Lórien, the Shipwright's Power, Wise Counsel */
function freePoints() {
  for (const m of mustered()) { if (flag(m, 'mightyHero')) m.freeM = 1; if (m.staff) m.freeW = 1; if (flag(m, 'freeWill')) m.freeW += 1; }
  // Wise Counsel: Elrond within 6" of Lindir at the start of the turn gains a free Will point
  for (const l of alive().filter(m => flag(m, 'wiseCounsel'))) for (const e of alive(l.side).filter(o => o.uid === 'elrond' && edge(o, l) <= 6)) { e.freeW += 1; log(`Wise Counsel: ${nm(e)} gains a free Will point this turn.`, e.side); }
}
/* The Serpent's Weapon (Raza): after deployment one enemy Hero is secretly chosen as his target; in a fight with it he has +2 Fight */
async function serpentTarget() {
  for (const r of mustered().filter(m => flag(m, 'serpentWeapon'))) {
    const sd = G.sides[r.side]; if (sd.razaT != null) continue;
    const hs = mustered(other(r.side)).filter(o => isHero(o) && !hiddenM(o)); if (!hs.length) continue;
    let t;
    if (isAI(r.side)) t = hs.find(o => o.general) || hs.sort((a, b) => TIERS[b.tier || 'minor'].rank - TIERS[a.tier || 'minor'].rank)[0];
    else { const q = await ask(`<h3>${esc(nm(r))}: The Serpent’s Weapon</h3><p>Secretly choose one enemy Hero as his target. In any fight with it he has +2 Fight.</p><div class="btnrow col">${hs.map(o => `<button data-v="${o.id}">${esc(nm(o))}</button>`).join('')}</div>`, r.side); t = G.models[+q.v] || hs[0]; }
    sd.razaT = t.id; log(`${nm(r)} has chosen his target (kept secret until they fight).`, r.side);
  }
}
/* "Is there a captain here ..." (Minas Tirith): while Denethor lives, Faramir passes every Courage Test and must Charge if he can */
const lordsWill = m => m.uid === 'faramir' && armyOf(m) === 'MT' && alive().some(o => o.uid === 'denethor' && armySide(o) === armySide(m));
/* Broken Mind (Denethor, Minas Tirith): after Priority is determined he takes an Intelligence Test. If he fails, the opponent controls him until
   the End Phase. He passes automatically while Boromir lives, and fails the first test after Boromir is slain. */
async function brokenMind() {
  for (const m of alive().filter(m => flag(m, 'brokenMind') && !m.mad)) {
    const sd = G.sides[m.side], groups = []; let ok;
    if (alive(m.side).some(o => o.uid === 'boromir_wt')) { ok = true; groups.push({ label: `Broken Mind ${nm(m)}: Boromir lives`, side: m.side, dice: [], ok: true, res: 'passed' }); }
    else if (sd.mindFails) { sd.mindFails = 0; ok = false; groups.push({ label: `Broken Mind ${nm(m)}: Boromir is slain`, side: m.side, dice: [], ok: false, res: 'failed' }); }
    else { await intGate(m, groups); ok = intTest(m, groups); }
    tray('Broken Mind', groups);
    if (ok) { log(`Broken Mind: ${nm(m)} keeps his wits this turn.`, m.side); continue; }
    madden(m);
    log(`Broken Mind: ${nm(m)} fails his Intelligence Test. ${SIDE[m.mad].naam} controls him this turn.`, m.side); flash(`Broken Mind: ${SIDE[m.mad].naam} controls ${nm(m)} this turn.`);
  }
}
/* m.mad: the side that controls him this turn. Nobody can use his Might, Will and Fate meanwhile, so they are put aside. He stays a model of his own
   Army (Broken Mind; Rules Manual, Friendly and Enemy), so the enemy may still attack him. */
function madden(m) {
  m.mad = other(m.side); m.kept = { M: m.M, W: m.W, F: m.F };
  if (flag(m, 'shattered')) m.kept = { M: 0, W: 0, F: 0 }; else m.M = m.W = m.F = 0;   // Thráin: nothing in his rule takes his Fate away
  m.freeM = m.freeW = 0; if (m.freeF) m.freeF = 0;
  G.ver++; refresh();
}
function sane(m) {
  if (m.lent) giveBack(m);
  for (const k of ['M', 'W', 'F']) m[k] += m.kept[k];
  delete m.mad; delete m.kept; G.ver++;
}
/* the controlling player Activates him as if he is one of their models: only then does he change sides, and only if he Charges does that last */
const canTake = m => !!(G && m.mad && !m.lent && m.alive && G.phase === 'move' && G.active === m.mad && G.mv && G.mv.sub !== 'heroic' && !m.st.act && !engaged(m) && !m.st.knocked && !m.fx.transfix && !m.paralysed);
function lend(m) { m.lent = m.side; m.side = m.mad; G.ver++; refresh(); }
function giveBack(m) { m.side = m.lent; delete m.lent; G.ver++; }
/* back to his own side once his Activation is over without a Charge */
function letGoMad(all) { for (const m of G.models) if (m.lent && !m.st.charged && (all || (m.st.act === 2 && G.cur !== m.id))) giveBack(m); }
async function newTurn() {
  G.turn++; G.fights = []; G.passed = {}; G.standFast = []; G.fx = {}; G.dec = {}; undo = []; G.cur = null; G.hcMove = null; G.hurlT = [];
  for (const m of G.models) { m.st = {}; m.fx = {}; if (m.paralysed) m.fx.transfix = 1; if (m.stunT === G.turn) m.st.stunned = 1; m.freeM = 0; m.freeW = 0; }
  freePoints();
  if (G.turn === 1) { await serpentTarget(); await longTermDeposit(); await priceOfGreed(); }
  G.powers = G.powers.filter(p => p.dur === 'e');
  for (const s of ['good', 'evil']) { const sd = G.sides[s]; if (!sd.broken && brokenNow(s)) { sd.broken = 1; log(`${sd.naam} is Broken: models must pass a Courage Test when they Activate.`, s); } }
  artTurn(); guardCamps();
  G.phase = 'priority'; refresh();
  let auto = null, autoBy = 'Palantír';
  const sar = alive('evil').find(m => flag(m, 'palantir'));
  if (sar && !G.sides.evil.palantir && G.turn > 1) {
    let use;
    if (isAI('evil')) use = window.AI ? AI.palantir() : false;
    else use = (await ask(`<h3>The Palantír</h3><p>Once per game Saruman may look into the Palantír and automatically win the roll for Priority.</p><div class="btnrow"><button class="seal" data-v="y">Use it</button><button data-v="n">Keep it</button></div>`, 'evil')).v === 'y';
    if (use) { G.sides.evil.palantir = 1; auto = 'evil'; log('Saruman gazes into the Palantír.', 'evil'); }
  }
  // "Do you think the eyes of the white tower are blind?" (Minas Tirith): once per game Denethor wins the roll for Priority; against the Palantír both are spent and the dice decide
  for (const m of alive().filter(m => m.uid === 'denethor' && armyOf(m) === 'MT' && !G.sides[m.side].eyes)) {
    const use = isAI(m.side) ? !!window.AI && AI.palantir() : (await ask(`<h3>The eyes of the White Tower</h3><p>Once per game Denethor may automatically win the roll for Priority.${auto ? ' Saruman has used the Palantír this turn: the dice then decide, and both are spent.' : ''}</p><div class="btnrow"><button class="seal" data-v="y">Use it</button><button data-v="n">Keep it</button></div>`, m.side)).v === 'y';
    if (use) { G.sides[m.side].eyes = 1; auto = auto ? null : m.side; log('“Do you think the eyes of the White Tower are blind?” Denethor looks into the Palantír.', m.side); }
  }
  { const a = await surpriseAttack(auto); if (a && a !== auto) autoBy = 'Surprise Attack'; auto = a; }   // Pits of Dol Guldur
  if (G.turn === 1) for (const s of ['good', 'evil']) { const el = mustered(s).find(m => flag(m, 'foresight')); if (el) { await rollGate(null, s, 'Foresight of the Eldar', { text: `${nm(el)} rolls for his Foresight points` }); G.sides[s].foresight = d6(); log(`Foresight of the Eldar: ${nm(el)} has ${G.sides[s].foresight} Foresight point${G.sides[s].foresight > 1 ? 's' : ''} to spend on Priority rolls.`, s); } }
  // Ambush (Wolves of Isengard): in Maelstrom of Battle they win the first Priority roll, unless both armies do
  if (G.turn === 1 && !auto && scenOf().arrive === 'maelstrom' && (G.sides.good.key === 'WI') !== (G.sides.evil.key === 'WI')) { auto = G.sides.good.key === 'WI' ? 'good' : 'evil'; G.ambushWin = 1; log('Ambush: Wolves of Isengard win the first roll for Priority.', auto); }
  let winner, rolled = null;
  if (!auto) await rollGate(null, 'any', `Priority – turn ${G.turn}`, { text: 'Both sides roll a D6; the highest chooses who acts first' });
  for (;;) {
    let g = d6(), e = d6();
    const mb = mirrorPrio(); if (mb === 'good') g++; else if (mb === 'evil') e++;
    if (mb && !auto) log(`The Mirror of Galadriel: ${SIDE[mb].naam} adds 1 to the Priority roll.`, mb);
    if (!auto) ({ g, e } = await rerollPriority(g, e, mb));
    if (!auto) { const add = await foresight(g, e); if (add.good) g += add.good; if (add.evil) e += add.evil; }
    if (auto) { winner = auto; tray(`Turn ${G.turn} · priority`, [{ label: G.turn === 1 && G.ambushWin ? 'Ambush' : autoBy, side: auto, dice: [], ok: true, res: `${SIDE[auto].naam} chooses` }]); break; }
    rolled = [{ label: 'Good', side: 'good', dice: [g] }, { label: 'Evil', side: 'evil', dice: [e] }];
    if (g !== e) { winner = g > e ? 'good' : 'evil'; tray(`Turn ${G.turn} · priority`, [{ label: mb === 'good' ? 'Good (+1 Mirror)' : 'Good', side: 'good', dice: [g] }, { label: mb === 'evil' ? 'Evil (+1 Mirror)' : 'Evil', side: 'evil', dice: [e] }, { label: 'Chooses priority', side: 'n', dice: [], ok: true, res: SIDE[winner].naam }]); break; }
    if (G.turn > 1) { winner = other(G.chooser); tray(`Turn ${G.turn} · priority`, [{ label: 'Good', side: 'good', dice: [g] }, { label: 'Evil', side: 'evil', dice: [e] }, { label: 'Tie: the other player chooses', side: 'n', dice: [], ok: true, res: SIDE[winner].naam }]); break; }
  }
  G.chooser = winner; G.prioWho = winner;
  if (G.turn === 1 && G.scen === 'lead_from_the_front') G.priority = winner;   // Matched Play Guide p.38: the highest roll simply has Priority
  else if (auto && autoBy === 'Surprise Attack') G.priority = winner;   // he must choose to have Priority
  else if (isAI(winner)) { G.priority = window.AI ? AI.choosePriority(winner) : winner; }
  else {
    const r = await ask(`<h3>Priority – turn ${G.turn}</h3>${rolled ? versusHTML(...rolled) : ''}<p><b>${SIDE[winner].naam}</b> chooses who has Priority this turn.</p>
      <div class="btnrow"><button class="seal" data-v="${winner}">${SIDE[winner].naam} takes Priority</button><button data-v="${other(winner)}">Give it to ${SIDE[other(winner)].naam}</button></div>`, winner);
    G.priority = r.v;
  }
  if (G.priority !== winner && alive(winner).some(m => m.uid === 'faramir')) G.pupil = { side: winner, turn: G.turn };   // Wizard's Pupil (Faramir)
  if (!auto && G.priority !== winner && alive(winner).some(m => flag(m, 'dunCommander'))) { G.gaveWay = { side: winner, turn: G.turn }; log('Dunlending Commander: Dunland Warriors within 6″ of General Targg re-roll To Wound rolls of 1 in Strikes this turn.', winner); }
  log(`Turn ${G.turn}: ${SIDE[G.priority].naam} has Priority.`, G.priority);
  await unholyResurrection();
  await brokenMind();
  await hornOfGorgoroth();
  await raiseTheBanners();
  await goblinSong();
  await fromTheDeep();
  drumStart();
  await startMovePhase();
}
/* After the roll for Priority the losing side may re-roll its own dice: with the Ring of Durin (once per game) or with Longbeard (Balin, for a Will point).
   A dice is re-rolled only once. mb: the side whose dice has the +1 of the Mirror of Galadriel */
async function rerollPriority(g, e, mb) {
  const roll = { g, e };
  for (const s of ['good', 'evil']) {
    const k = s === 'good' ? 'g' : 'e', mine = roll[k], theirs = roll[k === 'g' ? 'e' : 'g'], sd = G.sides[s];
    const tieWins = G.turn > 1 && other(G.chooser) === s, tieLoses = G.turn > 1 && !tieWins;
    if (mine > theirs || (mine === theirs && !tieLoses)) continue;
    const add = mb === s ? 1 : 0, need = theirs - add + (tieWins ? 0 : 1); if (need > 6) continue;   // no dice can win it
    const ring = sd.durinRing ? null : alive(s).find(m => m.gear.ringDurin && !m.paralysed), balin = alive(s).find(m => flag(m, 'longbeard') && will(m) > 0 && !m.paralysed);
    if (!ring && !balin) continue;
    let use;
    if (isAI(s)) use = window.AI && AI.rerollPriority ? AI.rerollPriority(s, (7 - need) / 6, balin, ring) : 'n';
    else use = (await ask(`<h3>Re-roll the Priority roll?</h3><p>${SIDE[s].naam} rolled <b>${mine}</b> for Priority against <b>${theirs}</b>. Your own dice may be rolled again; the new roll stands.</p>
      <div class="btnrow col">${balin ? `<button class="seal" data-v="balin">Longbeard: ${esc(nm(balin))} spends a Will point (${will(balin)} left)</button>` : ''}${ring ? `<button ${balin ? '' : 'class="seal" '}data-v="ring">The Ring of Durin (once per game)</button>` : ''}<button data-v="n">Keep the ${mine}</button></div>`, s)).v;
    if (use === 'ring' && ring) sd.durinRing = 1; else if (use === 'balin' && balin) spendWill(balin, 1); else continue;
    roll[k] = d6() + add;
    log(`${use === 'ring' ? `The Ring of Durin: ${nm(ring)}` : `Longbeard: ${nm(balin)} spends a Will point and`} re-rolls the Priority roll (${mine} → ${roll[k]}).`, s);
  }
  return roll;
}
/* Foresight of the Eldar: Elrond's player may spend Foresight points, each adding 1 to the Priority roll */
async function foresight(g, e) {
  const out = {};
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s], el = alive(s).find(m => flag(m, 'foresight'));
    if (!el || !sd.foresight) continue;
    const mine = s === 'good' ? g : e, theirs = s === 'good' ? e : g, tieWins = G.turn > 1 && G.chooser && other(G.chooser) === s;
    const need = theirs - mine + (tieWins ? 0 : 1);
    if (need < 1 || need > sd.foresight || mine + need > 6) continue;
    let use;
    if (isAI(s)) use = need <= 2;
    else use = (await ask(`<h3>Foresight of the Eldar</h3><p>${SIDE[s].naam} rolled <b>${mine}</b> for Priority against <b>${theirs}</b>. Spend ${need} of ${esc(nm(el).split(',')[0])}’s ${sd.foresight} Foresight point${sd.foresight > 1 ? 's' : ''} to win the roll?</p>
      <div class="btnrow"><button class="seal" data-v="y">Spend ${need}</button><button data-v="n">Keep them</button></div>`, s)).v === 'y';
    if (!use) continue;
    sd.foresight -= need; out[s] = need;
    log(`Foresight of the Eldar: ${SIDE[s].naam} spends ${need} point${need > 1 ? 's' : ''} and adds ${need} to the Priority roll (${sd.foresight} left).`, s);
  }
  return out;
}
const darkLord = s => G.models.find(m => m.side === s && m.uid === 'dark_lord_sauron');
function brokenNow(s) {
  if (isDM(s)) { const b = balrogOf(s); if (b) { if (!b.alive && !b.reserve) return true; if (b.w >= 6) return false; } }
  if (G.sides[s].key === 'BD') { const l = darkLord(s); if (l) { if (!l.alive && !l.reserve) return true; if (l.w >= 3) return false; } }   // "The power of the Ring could not be undone" (Barad-dûr)
  if (frodoArmy(s) && frodoLives(s)) return false;   // You have my sword: never Broken while Frodo lives
  // "You do not know pain, you do not know fear" (breakAt in the ARMY entry): the army breaks at 66% instead of 50%
  return casualties(s) > G.sides[s].start * ((ARMY[G.sides[s].key] || {}).breakAt || .5);
}
/* why an army that lost more than half its models is still not Broken (shown on the end screen) */
const hobbitNear = m => !!(G && G.models && G.models.some(o => o !== m && o.alive && o.side === m.side && frodoArmy(o.side) && U(o).kw.includes('Hobbit') && edge(o, m) <= 3));
const frodoArmy = s => ['FP', 'BF'].includes(G.sides[s].key);   // the armies with "You have my sword"
const frodoAlive = s => !!(G && G.models && G.models.some(o => o.alive && o.uid === 'frodo' && o.side === s));
const frodoLives = s => G.models.some(o => (o.alive || o.reserve) && o.uid === 'frodo' && o.side === s);   // also while he is still to arrive, or has escaped
function unbrokenWhy(s) {
  if (frodoArmy(s) && !G.sides[s].broken && frodoLives(s) && casualties(s) > G.sides[s].start * .5) return 'The Fellowship is not Broken while Frodo lives: "You have my sword".';
  if (G.sides[s].key === 'BD' && !G.sides[s].broken && !brokenNow(s) && casualties(s) > G.sides[s].start * .5) return `Barad-dûr is not Broken although more than half its models are lost: Sauron still has ${(darkLord(s) || { w: 0 }).w} Wounds (3 or more).`;
  if (G.sides[s].broken || brokenNow(s) || !isDM(s)) return '';
  const b = balrogOf(s); if (!b || !b.alive || b.w < 6) return '';
  if (casualties(s) <= G.sides[s].start * .5) return '';
  return `${G.sides[s].naam} is not Broken although more than half its models are lost: Dominion of the Balrog, the Balrog still has ${b.w} Wounds (6 or more).`;
}
function casualties(s) { return G.models.filter(m => m.side === s && !m.alive && !m.reserve && !m.engine).length + (G.sides[s].passLost || 0); }

/* ---------- heroic actions ---------- */
const HEROIC = { move: ['War Drum', 'Heroic Move', 'Heroic March', 'Heroic Resolve', 'Heroic Channelling'], shoot: ['Heroic Shoot', 'Heroic Accuracy'], fight: ['Heroic Combat', 'Heroic Strike', 'Heroic Strength', 'Heroic Defence', 'Heroic Challenge'] };
const UNIVERSAL = ['Heroic Move', 'Heroic Shoot', 'Heroic Combat'];
const HEROIC_TXT = {
  'War Drum': 'A free Heroic March. Activate the drummer first: friends within 12″ that his drum is for then move 3″ further (5″ when mounted or flying), end within 12″ of him and may not charge.',
  'Heroic Move': 'Acts first in the Move phase; friends within 6″ may move with him (With Me!).',
  'Heroic March': 'He and friends within 6″ move 3″ further (5″ when mounted or flying); he may not charge.',
  'Heroic Resolve': 'Friends within 6″ get a free Resist dice; he passes Courage tests for a Broken army.',
  'Heroic Channelling': 'His next power is cast as if he rolled a 6.',
  'Heroic Shoot': 'Shoots before everyone else. He may shout Loose!: friends within 6″ then shoot with him, or not at all this phase.',
  'Heroic Accuracy': 'He gains Sharpshooter and re-rolls failed In The Way tests.',
  'Heroic Combat': 'His fight is resolved first; if every enemy falls, he may move or charge again.',
  'Heroic Strike': 'Adds D3 to his Fight value for this phase.',
  'Heroic Strength': 'Doubles his Strength for his Strikes this turn (max 10).',
  'Heroic Defence': 'He is only wounded on a natural 6 this Fight phase.',
  'Heroic Challenge': 'Names an enemy Hero of the same or a higher tier within 6″: +1 Attack and +1 To Wound against him while they fight, and 1 Might back for slaying him. If he accepts, he gets the same, and both must charge each other until one falls.'
};
const freeCombat = m => !!(flag(m, 'demon') || flag(m, 'narsil') || (m.uid === 'lurtz' && armyOf(m) === 'LS') || (m.uid === 'eomer' && armyOf(m) === 'RE') || (m.uid === 'sharku' && armyOf(m) === 'WI') || (flag(m, 'ancestralFury') && m.st.charged && !isCav(m)) || kingsProtector(m));   // Ancestral Fury: Thorin, King Under the Mountain.   // Riders of Éomer: "To the King!"
/* Monstrous Rampage (Harad army bonus): a Hero atop a Mûmak may once per game declare a Heroic Combat for free */
const rampageFree = (m, h) => h === 'Heroic Combat' && armyOf(m) === 'HAR' && !m.rampageUsed && m.on != null && !!G.models[m.on] && G.models[m.on].cmd === m.id && (G.models[m.on].uid === 'mumak' || G.models[m.on].uid === 'royal_mumak');
/* “For Erebor!” (Army of Erebor): each friendly Hero may once per game declare a Heroic Combat for free */
const ereborFree = (m, h) => h === 'Heroic Combat' && armyOf(m) === 'AE' && !m.ereborUsed;
/* A Chance for Faramir … to show his Quality (Minas Tirith): once his army is Broken, a Heroic Resolve is free for him each turn */
const qualityFree = (m, h) => h === 'Heroic Resolve' && m.uid === 'faramir' && !!G.sides[m.side].broken;
function heroicCost(m, h) { if (qualityFree(m, h) || (h === 'Heroic March' && unleashed(m)) || (h === 'Heroic Combat' && m.st.bond != null) || (h === 'Heroic Defence' && lastStandDefence(m)) || (h === 'Heroic Challenge' && revengeFoe(m))) return 0; if (h === 'Heroic March' && raisedBanner(m.side, 'gundabad') && kwHas(m, 'Gundabad')) return 0;   // Raise the Banners: the Banner of Gundabad
  if (m.st.death && (h === 'Heroic Combat' || h === 'Heroic Strike')) return 0;   // “Death!” (Riders of Théoden)
  if (h === 'Heroic Move' && (m.st.freeMove || m.st.swiftHunter)) return 0;   // Embedded Axe (Bifur), Swift Hunter (Shelob in Cirith Ungol)
  if (h === 'Heroic Move' && m.fury != null && m.fury === G.turn - 1) return 0;   // Beorn's Fury (Radagast's Alliance)
  if (h === 'Heroic Combat' && m.elvenking != null && m.elvenking === G.turn - 1) return 0;   // Fury of the Elvenking (Thranduil)
  if (h === 'Heroic Combat' && (freeCombat(m) || rampageFree(m, h) || ereborFree(m, h))) return 0; return alive(other(m.side)).some(o => flag(o, 'wormtongue') && edge(o, m) <= 6) ? 2 : 1; }
/* War drum: in the Declare Heroic Actions step its bearer, Hero or not, may declare a Heroic March for free. It always calls At the Double!,
   12" far, for the friends with the keyword of the drum only. `m.st.drum` marks a Heroic March declared this way. */
const marchesToDrum = (m, o) => o !== m && o.side === m.side && o.alive && edge(o, m) <= 12 && !engaged(o) && !miasma(o) && !flag(o, 'loneHunter') && kwHas(o, flag(m, 'drumKw') || 'Isengard');
/* free: another rule lets him declare it without paying for it, also when it is not on his profile (Hearing Trumpet) */
function canDeclare(m, h, phase, free) {
  if (h === 'War Drum') return phase === 'move' && !!m.gear.drum && m.alive && !m.fx.transfix && !m.st.knocked && !m.paralysed && !corrupted(m) && !engaged(m);   // also for a model that is no Hero
  if (!m.alive || !isHero(m) || m.fx.transfix || m.st.knocked || corrupted(m)) return false;
  if (h === 'Heroic Combat' && flag(m, 'chariot')) return false;   // a Hero who rides a Chariot cannot declare it (Rules Manual p.101)
  if (h === 'Heroic Move' && flag(m, 'lumbering')) return false;   // Lumbering (Bombur)
  if (h === 'Heroic Move' && surprised(m) && !m.st.unsurprised) return false;   // Surprise Attack (Pits of Dol Guldur)
  const byWill = marchWill(m, h);   // March to the Lonely Mountain (Thorin's Company)
  if (!free && !byWill && !(UNIVERSAL.includes(h) || U(m).heroics.includes(h) || (h === 'Heroic March' && (rallies(m) || unleashed(m))) || (h === 'Heroic Strike' && (captainStrike(m) || trollHas(m, 'savvy'))) || (h === 'Heroic Defence' && lastStandDefence(m)))) return false;
  if (!free && !byWill && might(m) < heroicCost(m, h) && !rightHandOK(m, h)) return false;
  if (phase === 'move' && ['Heroic Move', 'Heroic March'].includes(h) && engaged(m)) return false;
  if (h === 'Heroic Shoot') return phase === 'shoot' && !engaged(m) && (!shootBar(m) || (!m.ringOn && looseList(m).length > 0));   // only offered when it lets somebody shoot
  if (phase === 'shoot' && engaged(m)) return false;   // Heroic Accuracy: never while Engaged (Rules Manual, Heroic Accuracy section); Deadly Shot only lets him shoot
  if (h === 'Heroic Challenge') return phase === 'fight' && (!!revengeFoe(m) || challengeTargets(m).length > 0);
  if (phase === 'fight' && rampageFree(m, h)) { const b = G.models[m.on]; return b.alive && !b.stampede && engaged(b); }   // Monstrous Rampage: he fights through his Mûmak
  if (phase === 'fight' && !engaged(m)) return false;   // a Supporting Hero would only lose his Support by it (Rules Manual p.104)
  if (h === 'Heroic Channelling' && !U(m).powers) return false;
  return true;
}
const prioLine = () => G.priority ? `<p class="prioline"><b class="${G.priority}">${SIDE[G.priority].naam}</b> has Priority this turn${G.prioWho && G.prioWho !== G.priority ? ` (${SIDE[G.prioWho].naam} won the roll and gave it away)` : G.prioWho ? ` (won the roll)` : ''}${G.phase === 'move' ? ' and moves first' : G.phase === 'shoot' ? ' and shoots first' : ' and chooses the order of the fights'}.</p>` : '';
/* Whips of the Master: a friendly Hero within 6" of a Taskmaster (the Taskmaster himself too) makes a Heroic Move, March or Shoot free on a 4+.
   Returns true when the Might point is not spent, false after a failed roll, null when the rule does not apply. */
const whipsNear = (m, h) => ['Heroic Move', 'Heroic March', 'Heroic Shoot'].includes(h) && heroicCost(m, h) >= 1 && alive(m.side).some(o => flag(o, 'whips') && edge(o, m) <= 6);
function whipsFree(m, h, groups) {
  if (!whipsNear(m, h)) return null;
  const r = d6(), ok = r >= 4;
  groups.push({ label: `Whips of the Master: ${nm(m)} (4+)`, side: m.side, dice: [r], ok, res: ok ? 'free' : 'Might spent' });
  return ok;
}
/* Heroic choice: tap a Hero's name to see where he stands. He gets a gold ring and the camera
   comes close. On a narrow screen (phone) the dialog steps aside until Back; on a wide screen it stays
   beside the table. */
let peekSave = null, peekRing = null;
const narrowScreen = () => innerWidth <= 760;
function clearPeekRing() { if (peekRing) { scene.remove(peekRing); peekRing = null; } }
function peekHero(id) {
  const m = G.models[id]; if (!m) return;
  clearPeekRing();
  peekRing = new THREE.Group();
  for (const d of [0, .12, .24]) peekRing.add(loop3(m.x, m.z, m.r + .7 + d, 0xf6c443, .95));
  scene.add(peekRing);
  if (narrowScreen() && !peekSave) peekSave = { p: camera.position.clone(), t: controls.target.clone() };
  hov = null; updateRings();
  const tgt = new V(m.x, heightAt(m.x, m.z) + .5, m.z);
  const dir = camera.position.clone().sub(controls.target); if (dir.length() < .1) dir.set(0, 1, 1);
  const pos = tgt.clone().addScaledVector(dir.normalize(), 16);
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  tween(500, k => { const q = ease(k); camera.position.lerpVectors(p0, pos, q); controls.target.lerpVectors(t0, tgt, q); });
  if (!narrowScreen()) return;
  $('modal').hidden = true;
  let bar = $('peekbar');
  if (!bar) { bar = document.createElement('div'); bar.id = 'peekbar'; document.body.appendChild(bar); bar.addEventListener('click', e => { if (e.target.closest('[data-back]')) peekBack(); }); }
  bar.innerHTML = `<span>${esc(nm(m).split(',')[0])}</span><button type="button" class="seal" data-back>Back to choice</button>`;
  bar.hidden = false;
}
/* leaving for the menu while looking at a Hero: the question itself comes back with Continue */
function dropPeek() { clearPeekRing(); peekSave = null; if ($('peekbar')) $('peekbar').hidden = true; }
function peekBack() {
  clearPeekRing();
  if (!peekSave) { $('peekbar') && ($('peekbar').hidden = true); return; }
  const s = peekSave; peekSave = null; updateRings();
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  tween(400, k => { const q = ease(k); camera.position.lerpVectors(p0, s.p, q); controls.target.lerpVectors(t0, s.t, q); });
  $('peekbar').hidden = true; $('modal').hidden = false;
}
$('box').addEventListener('click', e => { const b = e.target.closest('[data-peek]'); if (b) peekHero(+b.dataset.peek); });
async function declareHeroics(phase) {
  const cols = {}, dec = {}, at = {};   // at: the order in which they declared (coolHeaded)
  if (phase === 'fight') { await huntRingbearer(dec); await royalBonds(dec); }
  for (const id in dec) at[id] = 0;   // before all others
  if (phase === 'move') for (const s of ['good', 'evil']) if (isAI(s)) await swiftHunter(s, dec, at);
  const able = s => alive(s).filter(m => !dec[m.id] && HEROIC[phase].some(h => canDeclare(m, h, phase)));
  for (const s of ['good', 'evil']) cols[s] = able(s);
  const frodoOK = phase === 'fight' && G.sides.good.key === 'MOTW' && !G.sides.good.forFrodo && alive('good').some(m => m.uid === 'aragorn');
  let frodo = false;
  // the NPC declares first, so the player can respond
  const aiNotes = Object.entries(dec).filter(([id]) => G.models[id].st.swiftHunter || G.models[id].st.hunt && isAI(G.models[id].side)).map(([id, h]) => `${nm(G.models[id])}: ${h}`);
  for (const s of ['good', 'evil']) if (isAI(s) && window.AI) {
    const d = AI.heroics(phase, s, cols[s].map(m => ({ m, opts: HEROIC[phase].filter(h => canDeclare(m, h, phase)) })));
    for (const [id, h] of Object.entries(d)) { dec[id] = h; at[id] = 0; aiNotes.push(`${nm(G.models[id])}: ${h}`); }
    if (s === 'good' && frodoOK && AI.forFrodo()) frodo = true;
  }
  // a player's Shelob feeds once the NPC has declared; whoever she eats declares nothing
  if (phase === 'move') for (const s of ['good', 'evil']) if (!isAI(s)) { await swiftHunter(s, dec, at, aiNotes); cols[s] = able(s); }
  const humanCols = ['good', 'evil'].filter(s => !isAI(s) && (cols[s].length || (s === 'good' && frodoOK)));
  let docked = null;
  if (humanCols.length) {
    docked = $('modal').classList.contains('dock'); $('modal').classList.add('dock');   // the choice sits beside the table, as the fight panels do
    const colHTML = (s, one) => `<div>${one ? '' : `<h4 style="color:${SIDE[s].kleur}">${SIDE[s].naam}</h4>`}${cols[s].length ? cols[s].map(m => `<div class="hrow"><p class="hn"><button type="button" class="who heroName" data-peek="${m.id}" title="Show where he stands on the table">${esc(nm(m).split(',')[0])} <span aria-hidden="true">◎</span></button> <small title="${esc(mightTxt(m))}">${might(m)} Might${phase === 'move' && m.gear.drum ? ' · War Drum is free' : ''}${heroicCost(m) > 1 ? ' · costs 2 (Wormtongue)' : ''}${phase === 'fight' && kingsProtector(m) ? ' · Combat is free (The King’s Protector: if it succeeds he must go to Thorin)' : freeCombat(m) ? ' · Combat is free' : phase === 'fight' && ereborFree(m, 'Heroic Combat') ? ' · one free Combat' : ''}${phase === 'fight' && lastStandDefence(m) ? ' · Defence is free (Balin’s Last Stand)' : ''}${phase === 'fight' && revengeFoe(m) ? ' · Challenge of the enemy General is free (once)' : ''}${flag(m, 'coolHeaded') ? ' · free on a 5+' : ''}</small></p>
        <div class="pills" role="radiogroup" aria-label="Heroic Action for ${esc(nm(m))}"><label><input type="radio" name="h${m.id}" value="" checked><span>No</span></label>${HEROIC[phase].filter(h => canDeclare(m, h, phase)).map(h => `<label title="${esc(HEROIC_TXT[h] || '')}"><input type="radio" name="h${m.id}" value="${h}"><span>${h.replace('Heroic ', '')}</span></label>`).join('')}</div><p class="hdesc"></p></div>`).join('') : '<p class="muted">No Heroes able to act now.</p>'}
        ${s === 'good' && frodoOK ? `<label class="ch frodo"><input type="checkbox" name="forFrodo"> “For Frodo!” – Aragorn rallies his men (once per game)</label>` : ''}</div>`;
    const phaseTxt = `${phase[0].toUpperCase() + phase.slice(1)} phase · 1 Might each`;
    const firstTxt = G.priority ? `<b class="${G.priority}">${SIDE[G.priority].naam}</b> ${phase === 'move' ? 'moves' : phase === 'shoot' ? 'shoots' : 'picks the fights'} first` : '';
    if (NET) {
      // online: the player without Priority declares first, then the other answers
      const order = humanCols.slice().sort((a, b) => (a === G.priority) - (b === G.priority)), said = [];
      for (const s of order) {
        const r = await ask(`<h3>Heroic actions?</h3>
          <p class="sub">${SIDE[s].naam} · ${phaseTxt}${firstTxt ? ' · ' + firstTxt : ''}</p>${said.length ? `<p class="npcsay">${esc(SIDE[other(s)].naam)} declares: ${said.map(esc).join(' · ')}</p>` : ''}
          <div class="her one">${colHTML(s, true)}</div><div class="btnrow"><button class="seal" data-v="ok">Confirm</button></div>`, s);
        for (const m of cols[s]) { const h = r.vals['h' + m.id]; if (h) { dec[m.id] = h; at[m.id] = 1 + order.indexOf(s); said.push(`${nm(m)}: ${h}`); } }
        if (r.vals.forFrodo) { frodo = true; said.push('For Frodo!'); }
        if (!said.length) said.push('nothing');
      }
    } else {
    const r = await ask(`<h3>Heroic actions?</h3><p class="sub">${phaseTxt}${firstTxt ? ' · ' + firstTxt : ''}</p>
      ${aiNotes.length ? `<p class="npcsay">The NPC declares: ${aiNotes.map(esc).join(' · ')}</p>` : isAI(other(humanCols[0])) ? '<p class="npcsay">The NPC declares nothing.</p>' : ''}
      <div class="her ${humanCols.length === 1 ? 'one' : ''}">${humanCols.map(s => colHTML(s, humanCols.length === 1)).join('')}</div><div class="btnrow"><button class="seal" data-v="ok">Confirm</button></div>`);
    for (const s of humanCols) for (const m of cols[s]) { const h = r.vals['h' + m.id]; if (h) { dec[m.id] = h; at[m.id] = 1; } }
    if (r.vals.forFrodo) frodo = true;
    }
  }
  if (docked === false) $('modal').classList.remove('dock');
  clearPeekRing();
  for (const id in dec) if (dec[id] === 'War Drum') { dec[id] = 'Heroic March'; G.models[id].st.drum = 1; }
  const whips = [], mob = [], free = await masterOfBattle(dec, phase, mob);
  if (mob.length) tray('Master of Battle', mob);
  const heard = []; await hearingTrumpet(dec, phase, heard, free); if (heard.length) tray('Hearing Trumpet', heard);
  await coolHeaded(dec, phase, at);
  for (const [id, h] of Object.entries(dec)) {
    const m = G.models[id];
    if (free.has(+id)) continue;
    if (m.st.drum) { log(`${nm(m)} takes up the war drum: a Heroic March for free. He must Activate before the models that march with him.`, m.side); if (!isAI(m.side)) flash(`War Drum: activate ${nm(m)} first, then the friends within 12″ of him.`); continue; }
    if (whipsNear(m, h)) await rollGate(whips, m.side, 'Whips of the Master', { text: 'The Heroic Action is free', need: 4 });
    if (whipsFree(m, h, whips)) { log(`${nm(m)} declares ${h}; the Taskmaster's whip makes it free.`, m.side); continue; }
    if (rampageFree(m, h)) { m.rampageUsed = 1; m.st.rampage = 1; log(`${nm(m)} declares ${h} from atop the Mûmak: Monstrous Rampage makes it free (once per game).`, m.side); continue; }
    if (h === 'Heroic Challenge' && await wulfsRevenge(m)) continue;
    if (ereborFree(m, h)) { m.ereborUsed = 1; log(`${nm(m)} declares ${h}: “For Erebor!” makes it free (once per game).`, m.side); continue; }
    if (flag(m, 'coolHeaded') && heroicCost(m, h) > 0) {
      const need = flag(m, 'coolHeaded'); await rollGate(null, m.side, 'Cool-headed', { text: `${nm(m)}: his ${h} is free`, need });
      const r = d6(), ok = r >= need; tray('Cool-headed', [{ label: `Cool-headed: ${nm(m)}'s ${h} (${need}+)`, side: m.side, dice: [r], ok, res: ok ? 'free' : 'Might spent' }]);
      if (ok) { log(`${nm(m)} declares ${h}; Cool-headed: it is free.`, m.side); continue; }
    }
    if (await rightHand(m, h)) continue;
    if (await payMarch(m, h)) continue;
    // Family Ties: two relatives may have counted on the same Might Point
    const price = h === 'Heroic Challenge' && revengeFoe(m) ? heroicCost(m, 'Heroic Strike') : heroicCost(m, h);   // Wulf keeps his free Challenge and pays for this one
    if (might(m) < price) { delete dec[id]; log(`${nm(m)} has no Might left for his ${h}: his family has spent it.`, m.side); continue; }
    const last = h === 'Heroic Defence' && lastStandDefence(m);
    spendMight(m, price); log(`${nm(m)} declares ${h}${last ? ' for free: Balin’s Last Stand' : h === 'Heroic March' && unleashed(m) ? ' for free: Isengard Unleashed' : ''}.`, m.side);
  }
  if (whips.length) tray('Whips of the Master', whips);
  await sapFortitude(dec);
  imposingPresence(dec);
  lordOfBlades(dec, phase);
  if (frodo) {
    G.sides.good.forFrodo = 1; const ar = alive('good').find(m => m.uid === 'aragorn');
    for (const m of alive('good')) if (!flag(m, 'eagle') && edge(ar, m) <= 6) m.fx.forFrodo = 1;
    ar.fx.forFrodo = 1; log('“For Frodo!” – the men around Aragorn fight with new heart.', 'good');
  }
  return dec;
}

/* ---------- move phase ---------- */
/* The Army of Gundabad, once Priority is determined and while its General is alive on the battlefield */
const gundabadGeneral = s => { const g = G.sides[s].key === 'GUN' && G.models[G.sides[s].general]; return g && g.alive && !g.reserve ? g : null; };
async function hornOfGorgoroth() {
  for (const s of ['good', 'evil']) {
    if (G.sides[s].hornG || !gundabadGeneral(s)) continue;
    let use;
    // the NPC keeps it for the turn in which Courage decides most: an army is Broken; or the battle is well under way
    if (isAI(s)) use = !!(G.sides.good.broken || G.sides.evil.broken) || G.turn >= 6;
    else use = (await ask(`<h3>The Horn of Gorgoroth</h3><p>Once per game: until the end of the turn, friendly Gundabad models gain +2 on Courage Tests and all enemy models suffer -2.</p><div class="btnrow"><button class="seal" data-v="y">Blow the Horn</button><button data-v="n">Not yet</button></div>`, s)).v === 'y';
    if (!use) continue;
    G.sides[s].hornG = G.turn; log('The Horn of Gorgoroth sounds: +2 Courage for Gundabad and -2 for the enemy until the end of the turn.', s); G.ver++;
  }
}
const TOWER = { dolguldur: ['The Banner of Dol Guldur', 'all friendly Gundabad models count as in range of a banner'],
  gundabad: ['The Banner of Gundabad', 'friendly Gundabad Heroes may declare a Heroic March for free'],
  angmar: ['The Banner of Angmar', 'Gundabad models ignore a Wound on a natural 6; Berserkers pass Oblivious to Pain on a natural 5+'] };
const SONGS_GT = {
  batter: ['Batter and beat, make them stammer and squeak!', 'other Goblins treat the Goblin King as a banner with a range of 6″'],
  yelp: ['You can yammer and yelp but there ain’t no help!', 'other Goblins within 6″ of him cause Terror'],
  mutate: ['Abominations, mutations, deviations', 'other Goblins within 6″ of him ignore a Wound on a natural 6'],
  bones: ['Bones will be shattered, necks will be wrung', 'other Goblins within 6″ of him re-roll 1s To Wound in Strikes']
};
/* “I Feel A Song Coming On” (Goblin-town): one song each turn, never that of the turn before. The NPC sings for the fight when it is near, and for Terror when it is not */
async function goblinSong() {
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s], king = sd.key === 'GT' && alive(s).find(m => m.uid === 'goblin_king' && !hiddenM(m) && !m.paralysed); if (!king) continue;
    const last = sd.song && sd.song.turn === G.turn - 1 ? sd.song.k : null, may = Object.keys(SONGS_GT).filter(k => k !== last);
    let k;
    if (isAI(s)) {
      const foes = alive(other(s)), boys = alive(s).filter(o => o !== king && kwHas(o, 'Goblin') && edge(o, king) <= 6), near = boys.some(o => foes.some(e => edge(o, e) <= 6));
      k = (near ? ['bones', 'batter', 'mutate'] : ['mutate', 'yelp']).find(x => may.includes(x));
    } else k = (await ask(`<h3>“I Feel A Song Coming On”</h3><p>Which song does the Goblin King sing until the end of the turn?${last ? ' He may not repeat that of last turn.' : ''}</p><div class="btnrow col">${may.map(x => `<button data-v="${x}"><b>“${SONGS_GT[x][0]}”</b>: ${SONGS_GT[x][1]}</button>`).join('')}<button data-v="n">He does not sing</button></div>`, s)).v;
    if (!SONGS_GT[k]) continue;
    sd.song = { k, turn: G.turn }; log(`The Goblin King sings: “${SONGS_GT[k][0]}” (${SONGS_GT[k][1]}).`, s); G.ver++;
  }
}
async function raiseTheBanners() {
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s]; if (!gundabadGeneral(s)) continue;
    const last = sd.raised && sd.raised.turn === G.turn - 1 ? sd.raised.k : null, may = Object.keys(TOWER).filter(k => k !== last);
    let k;
    if (isAI(s)) {
      // far apart: march; otherwise the two fighting banners in turn
      const near = alive(s).some(m => alive(other(s)).some(e => edge(m, e) <= 14));
      k = (near ? ['dolguldur', 'angmar'] : ['gundabad', 'angmar']).find(x => may.includes(x));
    } else k = (await ask(`<h3>Raise the Banners</h3><p>Choose a banner on the signal tower. It lasts until the End Phase${last ? `; ${TOWER[last][0]} flew last turn and may not be raised again` : ''}.</p><div class="btnrow col">${may.map(x => `<button data-v="${x}"><b>${TOWER[x][0]}</b>: ${TOWER[x][1]}</button>`).join('')}<button data-v="n">None</button></div>`, s)).v;
    if (!TOWER[k]) continue;
    sd.raised = { k, turn: G.turn }; log(`Raise the Banners: ${TOWER[k][0]} (${TOWER[k][1]}).`, s); G.ver++;
  }
}
/* Stoic Defence (Army of Dale): once per game, at the start of a Move Phase, before Heroic Actions. A human player is only asked when an enemy is within 24" */
async function stoicDefence() {
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s]; if (sd.key !== 'AOD' || sd.stoic) continue;
    const mine = alive(s).filter(m => !hiddenM(m)), foes = alive(other(s)).filter(m => !hiddenM(m) && !m.engine);
    if (!mine.some(m => foes.some(e => edge(e, m) <= 24))) continue;
    const near = foes.filter(e => mine.some(m => edge(e, m) <= S(e).mv)).length;
    const go = isAI(s) ? !!(window.AI && AI.stoicDefence && AI.stoicDefence(s))
      : (await ask(`<h3>Stoic Defence</h3><p>Once per game: your models cannot Move this Move Phase, but may otherwise act as normal. Until the End Phase they have Dominant (2) and may re-roll failed To Wound rolls when making Strikes (${near} enem${near === 1 ? 'y is' : 'ies are'} within reach of your line now). Use it this turn?</p><div class="btnrow"><button data-v="y">Stand firm</button><button class="seal" data-v="n">Not now</button></div>`, s)).v === 'y';
    if (!go) continue;
    sd.stoic = G.turn; G.ver++;
    log('Stoic Defence: the Men of Dale hold their ground. They do not Move this Move Phase, have Dominant (2) and re-roll failed To Wound rolls in Strikes.', s);
  }
}
async function drumsInTheDeep() {
  for (const s of ['good', 'evil']) {
    if (!isDM(s) || G.sides[s].drumsDeep || !alive(s).length) continue;
    let use;
    if (isAI(s)) use = window.AI && AI.drumsDeep ? AI.drumsDeep(s) : false;
    else use = (await ask(`<h3>Drums in the Deep</h3><p>Once per game, at the start of a Move Phase: until the End Phase, enemy models suffer -1 on Courage Tests, friendly Moria Goblins gain +1 and count as being in range of a banner.</p><div class="btnrow"><button class="seal" data-v="y">Beat the drums</button><button data-v="n">Not yet</button></div>`, s)).v === 'y';
    if (!use) continue;
    G.sides[s].drumsDeep = G.turn;
    log('Drums in the Deep: the drums of Moria thunder until the End Phase.', s);
    G.ver++;
  }
}
/* Invoke the Bruinen (Rivendell army bonus): once per game, at the start of a Move Phase in which the army is Broken, while
   Elrond or Arwen is on the battlefield. A 25mm marker goes within 12" and Line of Sight of one of them; every enemy within 3"
   of it rolls a D6: equal to or over its Strength, or a natural 6, and it suffers a Strength 4 hit and is knocked Prone. */
const BRUINEN_R = .5;
const bruinenStr = o => isCav(o) ? U(o).stats[3] + (o.fx.enrage ? 2 : 0) : S(o).s;
const bruinenOdds = o => Math.max(1, 7 - Math.max(1, bruinenStr(o))) / 6;
function bruinenSpots(side) {
  const callers = alive(side).filter(m => m.uid === 'elrond' || m.uid === 'arwen'), foes = alive(other(side)).filter(o => !o.ringOn);
  const out = [];
  for (let x = -HALF + 1; x <= HALF - 1; x += 1) for (let z = -HALF + 1; z <= HALF - 1; z += 1) {
    const pt = { x, z, r: BRUINEN_R, height: .3, prone: 0 };
    const hit = foes.filter(o => edge(o, pt) <= 3);
    if (!hit.length || G.models.some(o => o.alive && cdist(o, pt) < o.r + BRUINEN_R)) continue;
    const by = callers.find(c => edge(c, pt) <= 12 && los(c, pt).vis > 0);
    if (!by) continue;
    out.push({ x, z, by: by.id, hit: hit.map(o => o.id), score: hit.reduce((a, o) => a + bruinenOdds(o) * (isHero(o) ? 2 : 1), 0) });
  }
  return out.sort((a, b) => b.score - a.score);
}
/* ---------- Minas Morgul and The Black Gate ---------- */
/* Temptation of Sauron and A Fell Light is in Them: the enemy player moves (and may charge with) this model.
   A charge follows the usual rules: a Terror target needs a Courage Test first. */
async function forcedCharge(t, e, spot, groups, why) {
  if (terrorOf(e, t)) { const ok = await courage(t, 'terror', groups, { vs: e }); if (!ok) { log(`${nm(t)} freezes in terror before ${nm(e)} and stays where it is.`, t.side); return false; } }
  t.x = spot.x; t.z = spot.z; t.st.moved = spot.cost || .001; t.st.charged = 1; t.st.chargeTerrain = roughCharge(t);
  t.rot = Math.atan2(e.x - t.x, e.z - t.z); e.rot = Math.atan2(t.x - e.x, t.z - e.z); snapRot(e); G.ver++;
  noteCharge(t, e); animPath(t, spot.pts || [[t.x, t.z]]); await greedTest(t);
  log(`${why}: ${nm(t)} is made to charge ${nm(e)}.`, e.side);
  await elkCharge(t, e);
  return true;
}
const temptTargets = s => alive(other(s)).filter(t => !t.undeployed && !engaged(t) && !t.paralysed && !warded(t, s));
async function temptationOfSauron() {
  for (const s of ['good', 'evil']) {
    if (G.sides[s].key !== 'BG' || !alive(s).length) continue;
    const pool = temptTargets(s); if (!pool.length) continue;
    let t = null;
    if (isAI(s)) t = window.AI && AI.temptTarget ? AI.temptTarget(s, pool) : null;
    else {
      const top = pool.slice().sort((a, b) => (isHero(b) - isHero(a)) || (S(b).i - S(a).i) || (cdist(a, nearestFoe(a)) - cdist(b, nearestFoe(b)))).slice(0, 8);
      const r = await ask(`<h3>Temptation of Sauron</h3><p>Choose one enemy model: it takes an Intelligence Test and, if it fails, you move it up to its full Move (and may make it charge). It cannot move again this Move Phase.</p><div class="btnrow col">${top.map(o => `<button data-v="${o.id}">${esc(nm(o))} · Intelligence ${S(o).i}+</button>`).join('')}<button class="seal" data-v="n">No one</button></div>`, s);
      t = r.v === 'n' ? null : G.models[+r.v] || null;
    }
    if (!t || !t.alive) continue;
    const groups = [];
    log(`Temptation of Sauron: the Eye turns on ${nm(t)}.`, s);
    await intGate(t, groups); const ok = intTest(t, groups); tray('Temptation of Sauron', groups);
    if (ok) { log(`${nm(t)} resists the Temptation of Sauron.`, t.side); continue; }
    if (await steadfast(t, 'the Temptation of Sauron')) continue;
    t.st.compelled = 1;   // it cannot move later this Move Phase, whatever the outcome
    await temptMove(s, t);
    refresh();
  }
}
function nearestFoe(m) { return alive(other(m.side)).sort((a, b) => cdist(a, m) - cdist(b, m))[0] || m; }
async function temptMove(s, t) {
  const groups = [], mv = S(t).mv;
  const charges = alive(s).filter(e => !e.undeployed && canSee(t, e)).map(e => ({ e, sp: chargeSpot(t, e) })).filter(o => o.sp && o.sp.cost <= mv + 1e-6);
  if (isAI(s)) {
    const d = window.AI && AI.temptMove ? AI.temptMove(t, charges) : null;
    if (!d) log(`Temptation of Sauron: ${nm(t)} falters, but is left where it stands.`, s);
    if (d && d.charge) { const o = charges.find(c => c.e === d.charge); if (o) await forcedCharge(t, o.e, o.sp, groups, 'Temptation of Sauron'); }
    else if (d && d.x != null) { const p = findPath(t, d.x, d.z, 'move'); if (!p.err && p.cost <= mv + 1e-6) { t.x = d.x; t.z = d.z; t.st.moved = p.cost || .001; G.ver++; animPath(t, p.pts); log(`Temptation of Sauron: ${nm(t)} is led ${fmt(p.cost)} astray.`, s); } }
    if (groups.length) tray('Temptation of Sauron', groups);
    return;
  }
  const r = await ask(`<h3>Temptation of Sauron</h3><p>${esc(nm(t))} fails. Move it up to ${fmt(mv)}, or make it charge one of your models.</p><div class="btnrow col">${charges.map(o => `<button data-v="c${o.e.id}">Charge ${esc(nm(o.e))} (${fmt(o.sp.cost)})</button>`).join('')}<button class="seal" data-v="m">Move it: click a spot</button><button data-v="n">Leave it where it is</button></div>`, s);
  if (r.v[0] === 'c') { const o = charges.find(c => c.e.id === +r.v.slice(1)); if (o) await forcedCharge(t, o.e, o.sp, groups, 'Temptation of Sauron'); if (groups.length) tray('Temptation of Sauron', groups); return; }
  if (r.v !== 'm') return;
  await new Promise(done => { G.compel = { caster: alive(s)[0].id, target: t.id, full: 2, done }; G.ver++; refresh(); flash(`Click where ${nm(t)} must go (max ${fmt(mv)}; not into your Control Zones). Esc leaves it.`); });
}
/* A Fell Light is in Them: at the end of a Spectre's move, an enemy within 12" in sight takes an Intelligence Test;
   a failure and it walks straight at the Spectre (and may be made to charge it) */
async function fellLight(m) {
  if (!m.alive || !flag(m, 'fellLight')) return;
  const pool = alive(other(m.side)).filter(t => !t.undeployed && !engaged(t) && !t.paralysed && edge(m, t) <= 12 && canSee(m, t));
  if (!pool.length) return;
  let t = null;
  if (isAI(m.side)) t = window.AI && AI.fellLight ? AI.fellLight(m, pool) : null;
  else {
    const top = pool.slice().sort((a, b) => edge(m, a) - edge(m, b)).slice(0, 8);
    const r = await ask(`<h3>A Fell Light is in Them</h3><p>${esc(nm(m))} may lure one enemy within 12″: it takes an Intelligence Test and, if it fails, walks straight towards the Spectre.</p><div class="btnrow col">${top.map(o => `<button data-v="${o.id}">${esc(nm(o))} · ${fmt(edge(m, o))} · Intelligence ${S(o).i}+</button>`).join('')}<button class="seal" data-v="n">No one</button></div>`, m.side);
    t = r.v === 'n' ? null : G.models[+r.v] || null;
  }
  if (!t || !t.alive) return;
  const groups = [];
  await intGate(t, groups);
  const ok = intTest(t, groups);
  if (ok) { tray('A Fell Light is in Them', groups); log(`${nm(t)} resists the fell light of ${nm(m)}.`, t.side); return; }
  if (await steadfast(t, 'the fell light', groups)) { tray('A Fell Light is in Them', groups); return; }
  t.st.compelled = 1; t.st.noMove = 1; t.st.act = 2; t.st.fellLight = 1;   // no further move, no Active abilities this turn
  // straight towards the Spectre, stopping at another enemy's Control Zone, an obstacle or another model
  const L = cdist(t, m) || 1, dx = (m.x - t.x) / L, dz = (m.z - t.z) / L, mv = S(t).mv, step = .1;
  let used = 0, x = t.x, z = t.z, reach = false;
  for (let k = 1; k <= 400; k++) {
    const nx = t.x + dx * step * k, nz = t.z + dz * step * k;
    const c = step * costMul(t, nx, nz); if (used + c > mv + 1e-6) break;
    if (Math.hypot(nx - m.x, nz - m.z) - m.r - t.r <= .005) { reach = true; break; }
    if (blockedAt(nx, nz, t, 1, m) || inWood(nx, nz) && flag(t, 'fly')) break;
    if (alive(m.side).some(o => o !== m && hasCZ(o) && Math.hypot(nx - o.x, nz - o.z) - o.r - t.r < 1)) break;
    if (alive().some(o => o !== t && o !== m && Math.hypot(nx - o.x, nz - o.z) - o.r - t.r < .01)) break;
    x = nx; z = nz; used += c;
  }
  let charge = false;
  if (reach) {
    if (isAI(m.side)) charge = !isCav(t) && !isMonster(t);
    else charge = (await ask(`<h3>A Fell Light is in Them</h3><p>${esc(nm(t))} reaches ${esc(nm(m))}. Make it charge the Spectre?</p><div class="btnrow"><button class="seal" data-v="y">Charge</button><button data-v="n">Stop just short</button></div>`, m.side)).v === 'y';
  }
  if (charge) {
    const sp = { x: m.x - dx * (m.r + t.r + .005), z: m.z - dz * (m.r + t.r + .005) };
    sp.cost = used + step; sp.pts = [[t.x, t.z], [sp.x, sp.z]];
    if (!blockedAt(sp.x, sp.z, t, 0, m) && await forcedCharge(t, m, sp, groups, 'A Fell Light is in Them')) { tray('A Fell Light is in Them', groups); return; }
  }
  if (used > 0) { const pts = [[t.x, t.z], [x, z]]; t.x = x; t.z = z; t.st.moved = used; G.ver++; animPath(t, pts); log(`A Fell Light is in Them: ${nm(t)} walks ${fmt(used)} towards ${nm(m)}.`, m.side); }
  else log(`A Fell Light is in Them: ${nm(t)} is held but cannot move closer.`, m.side);
  tray('A Fell Light is in Them', groups);
}
/* Kardûsh the Firecaller: Heart of Darkness and Shadow Pawn, at the start of the Move Phase */
async function kardushRites() {
  for (const k of G.models.filter(o => o.alive && (flag(o, 'heartDark') || flag(o, 'shadowPawn')))) {
    const s = k.side, ai = isAI(s), spent = o => (U(o).mwf || [0, 0])[1] - o.W;
    const wraiths = alive(s).filter(o => kwHas(o, 'Ringwraith') && edge(o, k) <= 6 && spent(o) > 0);
    if (flag(k, 'shadowPawn') && wraiths.length) {
      let w = null;
      if (ai) w = window.AI && AI.shadowPawn ? AI.shadowPawn(k, wraiths) : null;
      else { const r = await ask(`<h3>Shadow Pawn</h3><p>${esc(nm(k))} may give his life: one friendly Ringwraith within 6″ regains D6 Will points spent earlier.</p><div class="btnrow col">${wraiths.map(o => `<button data-v="${o.id}">${esc(nm(o))} · ${o.W} of ${(U(o).mwf || [0, 0])[1]} Will left</button>`).join('')}<button class="seal" data-v="n">Not now</button></div>`, s); w = r.v === 'n' ? null : G.models[+r.v] || null; }
      if (w) {
        await rollGate(null, s, 'Shadow Pawn', { text: `${nm(w)} regains D6 Will` });
        const r = d6(), back = Math.min(r, spent(w)); w.W += back;
        tray('Shadow Pawn', [{ label: `Shadow Pawn: ${nm(w)} regains D6 Will`, side: s, dice: [r], ok: true, res: `+${back} Will` }]);
        log(`Shadow Pawn: ${nm(k)} is consumed; ${nm(w)} regains ${back} Will.`, s); kill(k, 'is consumed by the shadow (Shadow Pawn)'); continue;
      }
    }
    if (flag(k, 'heartDark') && spent(k) > 0) {
      const orcs = alive(s).filter(o => !isHero(o) && kwHas(o, 'Orc') && edge(o, k) <= 6 && !o.undeployed);
      if (!orcs.length) continue;
      let o = null;
      if (ai) o = window.AI && AI.heartDark ? AI.heartDark(k, orcs) : null;
      else { const r = await ask(`<h3>Heart of Darkness</h3><p>${esc(nm(k))} may sacrifice a friendly Orc Warrior within 6″ to regain D3 Will points (${k.W} of ${(U(k).mwf || [0, 0])[1]} left).</p><div class="btnrow col">${orcs.slice(0, 8).map(q => `<button data-v="${q.id}">${esc(nm(q))} · ${fmt(edge(k, q))}</button>`).join('')}<button class="seal" data-v="n">Not now</button></div>`, s); o = r.v === 'n' ? null : G.models[+r.v] || null; }
      if (o) {
        await rollGate(null, s, 'Heart of Darkness', { text: `${nm(k)} regains D3 Will` });
        const r = d3(), back = Math.min(r, spent(k)); k.W += back;
        tray('Heart of Darkness', [{ label: `Heart of Darkness: ${nm(k)} regains D3 Will`, side: s, dice: [r], ok: true, res: `+${back} Will` }]);
        kill(o, `is sacrificed by ${nm(k)} (Heart of Darkness)`); log(`Heart of Darkness: ${nm(k)} regains ${back} Will.`, s);
      }
    }
  }
}
/* Crown of Morgul: once per game, at the start of a Fight Phase, the Witch-king's blade ignites until the end of the turn */
async function crownFire() {
  for (const m of G.models.filter(o => o.alive && flag(o, 'crown') && !o.crownUsed)) {
    if (!G.fights.some(f => f[m.side].includes(m.id))) continue;   // only worth it when he fights
    let go;
    if (isAI(m.side)) go = window.AI && AI.crownFire ? AI.crownFire(m) : true;
    else go = (await ask(`<h3>Crown of Morgul</h3><p>Once per game: ignite ${esc(nm(m))}'s blade? Until the end of the turn, every model Wounded by his Strikes is Set Ablaze.</p><div class="btnrow"><button class="seal" data-v="y">Ignite the blade</button><button data-v="n">Not now</button></div>`, m.side)).v === 'y';
    if (!go) continue;
    m.crownUsed = 1; m.crownLit = G.turn; log(`${nm(m)}'s blade bursts into pale flame (Crown of Morgul).`, m.side); G.ver++;
  }
}
/* Will of Evil: in the End Phase a Ringwraith that was in a Combat this turn loses 1 Will, unless it fought an Invisible model; at 0 it is banished */
function willOfEvilEnd() {
  for (const m of alive().filter(o => flag(o, 'willOfEvil'))) {
    const fs = (G.fights || []).filter(f => f[m.side].includes(m.id) || f.sup[m.side].includes(m.id));
    if (!fs.length || (armyOf(m) === 'BR' && kwHas(m, 'Ringwraith'))) continue;   // The Will of Sauron (The Black Riders)
    if (fs.some(f => f[other(m.side)].some(i => G.models[i].ringOn))) { log(`Will of Evil: ${nm(m)} fought an Invisible foe and keeps its Will.`, m.side); continue; }
    if (flag(m, 'sundered') && !fs.some(f => f.lost === m.side)) { log(`Armour of the Sundered Land: ${nm(m)}'s side lost no Combat, so he keeps his Will.`, m.side); continue; }
    m.W = Math.max(0, m.W - 1); log(`Will of Evil: ${nm(m)} gives up a Will point for fighting (${m.W} left).`, m.side);
    banishWill(m);
  }
}
