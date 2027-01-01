/* War Table – rules engine, part 13 of 16: the step-by-step flow, the HUD, cards and markers. The parts share their names and load in this order (index.html). */
/* ================= Flow: one step forward, for player and NPC ================= */
async function advance() {
  if (!G) return;
  if (G.compel && G.compel.done) return escape();   // leave the model where it stands
  if (G.phase === 'deploy') { const bad = deployProblems(); if (bad) return flash(bad); undo = []; placeMirror(); autoTreasure(); autoDwarfMirrors(); await chooseNight(); autoMarkers(); await goldSetup(); await ballistaeAssault(); if (await wargScouts()) return; G.phase = 'priority'; return newTurn(); }
  if (G.phase === 'move') { G.compel = null; G.pick = null; G.lightning = null; return nextMove(); }
  if (G.phase === 'shoot') return nextShoot();
  if (G.phase === 'fight') return nextFight();
}
let aiBusy = false, aiTimer = 0;
function aiPump() {
  clearTimeout(aiTimer);
  aiTimer = setTimeout(aiStep, FAST ? 0 : 250);
}
async function aiStep() {
  if (!G || aiBusy || busy || !window.AI || G.phase === 'over' || !$('modal').hidden && !FAST) { if (G && !aiBusy && G.phase !== 'over' && (isAI('good') || isAI('evil'))) aiTimer = setTimeout(aiStep, 400); return; }
  const want = whoActs(); if (!want || !isAI(want)) return;
  if (saveDue) saveBattle();   // the NPC is about to act: a good moment to keep the battle
  aiBusy = true; refresh();
  try {
    if (G.phase === 'deploy' && G.dep) {
      const D = G.dep;
      if (D.stage === 'objectives' && isAI(D.who)) { const sp = aiObjSpot(D.who); if (sp) depPlaceObj(D.who, sp[0], sp[1]); }
      else if (D.stage === 'treasure' && isAI(D.who)) { autoTreasure(); await depContinue(); }
      else if (D.stage === 'mirrors' && isAI(D.who)) { autoDwarfMirrors(); await depFinish(); }
      else if (D.stage === 'markers' && isAI(D.who)) { autoMarkers(false); await nextMarker(); }
      else if (D.stage === 'warbands' && D.cur && isAI(D.cur.side)) depDone(D.cur.side, true);   // its warband stands where the engine put it: a spot the terrain leaves no room for must not stop the battle
    }
    else if (G.phase === 'deploy') await advance();
    else if (G.lesson && (G.phase === 'move' || G.phase === 'shoot')) { await WTLEARN.enemy(G.phase); await advance(); }   // in a lesson the enemy does what the lesson needs
    else if (G.phase === 'move') { await AI.movePhase(G.active); await advance(); }
    else if (G.phase === 'shoot') { await AI.shootPhase(G.active); await advance(); }
    else if (G.phase === 'fight') {
      if (G.hcMove) { await AI.hcMove(G.hcMove.ids.slice()); if (G.hcMove) await endHcMove(); }
      else {
        const open = G.fights.filter(f => !f.done), hc = open.find(f => f.hunt) || open.find(f => f.hc), next = hc || (open.length > 1 && AI.nextFight && AI.nextFight(open, G.priority)) || open[0];
        if (next) await openCombat(next); else await advance();
      }
    }
  } catch (err) { console.error(err); }
  aiBusy = false; refresh();
}
function whoActs() {
  if (!G) return null;
  if (G.compel && G.compel.done) return G.models[G.compel.caster].side;   // the enemy player moves this model, whoever is active
  if (G.placeW && (G.placeW.arrive || G.placeW.spot)) return G.placeW.who;   // the opponent may be the one who picks where a Warband arrives
  if (G.phase === 'deploy') return G.dep && G.dep.stage !== 'done' ? (G.dep.cur ? G.dep.cur.side : G.dep.who) : isAI('good') && isAI('evil') ? 'good' : null;
  if (G.phase === 'move' || G.phase === 'shoot') return G.active;
  if (G.phase === 'fight') { if (G.hcMove) return G.models[G.hcMove.ids[0]].side; return G.fights.some(f => !f.done) ? G.priority : G.priority; }
  return null;
}
const aiTurn = () => G && isAI(whoActs()) && G.phase !== 'over';
/* input is closed on this screen: the NPC or the online opponent is acting */
const blocked = () => !!G && G.phase !== 'over' && (aiTurn() || (!!NET && !G.backPick && (G.phase === 'priority' || G.phase === 'end' || (!!whoActs() && !mine(whoActs())) || (G.phase === 'deploy' && G.depReady && G.depReady[actor || NET.side]))));

/* a Back Away waits for the player at this screen */
const myBack = () => !!G && !!G.backPick && !!G.models[G.backPick.id] && mine(G.models[G.backPick.id].side);

/* ================= Display ================= */
function renderHint() {
  const h = $('hint'); if (h.classList.contains('bad') || !G) return;
  const side = SIDE[G.active] && SIDE[G.active].naam; let t = '';
  if (G.backPick && !myBack()) t = `Your opponent chooses where ${G.backPick.name || 'the model'} backs away.`;
  else if (G.backPick) t = `${G.backPick.name || 'The model'} loses: tap on the gold band where it backs away (1″ in a straight line).`;
  else if (G.placeW && G.placeW.arrive && mine(G.placeW.who)) t = arriveHint();
  else if (G.placeW && G.placeW.spot && mine(G.placeW.who)) t = G.placeW.text;
  else if (tool === 'measure') t = 'Measuring tape: click a start point and an end point. Esc stops.';
  else if (tool === 'eye') t = 'Model’s eye view: drag to look around. Esc or the button returns.';
  else if (focusF) { const F = fightMembers(focusF); t = `Fight: ${F.good.map(nm).join(', ')} against ${F.evil.map(nm).join(', ')}${F.sg.length + F.se.length ? ' (with spear support)' : ''}. Hover a name in the panel to find the model.`; }
  else if (G.phase === 'over') t = 'The battle is over.';
  else if (aiTurn()) t = `The NPC (${SIDE[whoActs()].naam}) is thinking…`;
  else if (NET && G.phase === 'deploy' && G.depReady && G.depReady[NET.side]) t = 'Your deployment is done. Waiting for your opponent…';
  else if (blocked()) t = whoActs() ? `Your opponent (${SIDE[whoActs()].naam}) is playing…` : 'One moment…';
  else if (G.phase === 'deploy' && G.dep) t = depHint();
  else if (G.phase === 'deploy') t = `Deployment: move your models ${zoneWords()} and within 6″ of their Captain. Click a model, then a spot; the Group button places several at once.`;
  else if (G.lightning) t = 'Conjure Lightning: click a point at least 12″ from your own models.';
  else if (G.compel) t = `${['Compel', 'Eldamar Madrigal', 'Temptation of Sauron', 'Sauron’s Will'][G.compel.full || 0]}: click where ${nm(G.models[G.compel.target])} must go.`;
  else if (G.pick) t = `${G.pick.key === 'lore' ? 'Loremaster' : G.pick.key === 'screech' ? 'Screech of the Nazgûl' : G.pick.key.startsWith('song_') ? SONGS[G.pick.key.slice(5)][0] : POWERS[G.pick.key].naam}: click the target within ${G.pick.rng}″.`;
  else if (G.hcMove) t = G.hcMove.what === 'Barge' ? `Barge: ${nm(G.models[G.hcMove.ids[0]])} may move ${G.hcMove.mv}″ – click a spot, or an enemy to charge.` : 'Heroic Combat: click where the Hero goes, or an enemy to charge.';
  else if (G.scouts) t = `Warg Scouts: ${G.phase === 'move' ? `up to ${G.scouts.left} Warriors may Move now (${G.scouts.left - G.scouts.used.length} still to choose), without charging. Then press the button.` : 'the scouts may shoot now. Then press the button.'}`;
  else if (G.phase === 'move') t = G.mv && G.mv.sub === 'heroic' ? `${nm(G.models[G.mv.hero])} acts first (Heroic Move), then his With Me group.` : (group.size > 1 ? (matchMedia('(pointer: coarse)').matches ? `Group of ${groupList().length}: tap the board to move them together. The Group button clears it.` : `Group of ${groupList().length}: click the board to move them together (Esc clears).`) : `${G.active === G.priority ? side + ' has Priority and activates first.' : side + ' activates.'} ${matchMedia('(pointer: coarse)').matches ? 'Tap a model, then the board to move or an enemy to charge.' : 'Pick a model, then click the board to move or an enemy to charge.'}`);
  else if (G.phase === 'shoot' && G.sh && G.sh.sub === 'heroic') t = `Heroic Shoot: ${nm(G.models[G.sh.hero])} shoots first${alive(G.active).some(m => m.st.loosed === G.sh.hero) ? ', with every friend he called (Loose!)' : ''}. Pick a shooter and a target, then press Heroic Shoot done.`;
  else if (G.phase === 'shoot') t = alive(G.active).some(m => !canShoot(m)) ? `${side} shoots. Pick a shooter and point at an enemy to see the line of sight.` : `${side} has nobody who can shoot.`;
  else if (G.phase === 'fight') { const n = G.fights.filter(f => !f.done).length, hc = G.fights.filter(f => !f.done && f.hc && f.hc.length).length; t = !n ? 'All fights are resolved.' : hc ? `Heroic Combat: resolve the red fight${hc > 1 ? 's' : ''} marked ! first (${hc} of ${n} left). The other fights wait.` : `${SIDE[G.priority].naam} chooses the order: click a fight (${n} left).`; }
  h.textContent = t;
}
let lastTopB = 0;
addEventListener('resize', () => { lastTopB = 0; if (G) renderTop(); });
function renderTop() {
  const order = ['deploy', 'priority', 'move', 'shoot', 'fight', 'end'], i = order.indexOf(G.phase === 'over' ? 'end' : G.phase);
  document.querySelectorAll('#phases li').forEach(li => { const j = order.indexOf(li.dataset.p); li.className = j === i ? 'now' : j < i ? 'done' : ''; if (li.dataset.p === 'priority') li.innerHTML = G.priority && ['move', 'shoot', 'fight', 'end'].includes(G.phase) ? `Priority <span class="pw ${G.priority}" title="${SIDE[G.priority].naam} has Priority">⚑ ${SIDE[G.priority].naam}</span>` : 'Priority'; });
  const br = ['good', 'evil'].filter(s => G.sides[s].broken).map(s => SIDE[s].naam);
  $('turn').innerHTML = G.phase === 'deploy' ? 'Before the battle' : G.phase === 'over' ? 'Battle over' : G.scouts ? 'Warg Scouts' : `Turn ${G.turn} · <span class="chip ${G.active}">${SIDE[G.active].naam}${isAI(G.active) ? ' · NPC' : NET ? (G.active === NET.side ? ' · you' : ' · opponent') : ''}</span>${br.length ? ' · Broken: ' + br.join(', ') : ''}`;
  { if (night()) $('turn').innerHTML += '<span class="tsep"> · </span><span title="Fighting at Night: models see 12″ far, and shots gain +1 To Wound against models in the dark">Night</span>'; const os = objStatus(); if (os || G.phase !== 'deploy') $('turn').innerHTML += `<span class="tsep"> · </span><a id="objBar" title="Show the Victory Points right now">${os || 'Score'}</a>`; }
  const n = $('next'); let lab = 'Done', dis = busy || blocked() || !!(G.placeW && (G.placeW.arrive || G.placeW.spot));
  if (G.phase === 'over') { lab = 'To the menu'; dis = false; }
  else if (myBack()) { lab = 'Your turn: tap the gold band'; dis = true; }   // also when the NPC or the opponent holds the Priority
  else if (aiTurn()) lab = 'NPC is playing…';
  else if (NET && G.phase === 'deploy' && G.depReady && G.depReady[NET.side]) lab = 'Waiting for opponent…';
  else if (blocked()) lab = 'Opponent is playing…';
  else if (G.phase === 'deploy' && G.dep) lab = G.dep.stage === 'warbands' && G.dep.cur ? 'Warband placed' : G.dep.stage === 'objectives' ? 'Place an objective' : G.dep.stage === 'mirrors' ? 'Place a mirror' : G.dep.stage === 'markers' ? (G.dep.mk === 'campfire' ? 'Place the Campfire' : 'No more Livestock') : G.dep.stage === 'treasure' ? 'Hide the treasure' : 'Deployment';
  else if (G.phase === 'deploy') lab = 'Deployment done';
  else if (G.compel && G.compel.done) lab = 'Leave it there';
  else if (G.hcMove) lab = G.hcMove.what === 'Barge' ? 'Done with the Barge' : 'Done with Heroic Combat';
  else if (G.scouts) lab = G.phase === 'move' ? 'Scouts have moved' : 'Start the battle';
  else if (G.phase === 'move') lab = G.mv && G.mv.sub === 'heroic' ? 'Heroic Move done' : arrivalsLeft(G.active).length ? `${SIDE[G.active].naam}: roll for arrivals` : `${SIDE[G.active].naam}: end activations`;
  else if (G.phase === 'shoot') lab = G.sh && G.sh.sub === 'heroic' ? 'Heroic Shoot done' : `${SIDE[G.active].naam}: end shooting`;
  else if (G.phase === 'fight') { const o = G.fights.filter(f => !f.done).length; lab = o ? `${o} fight${o > 1 ? 's' : ''} left` : 'End turn'; dis = dis || o > 0; }
  else if (G.phase === 'priority' || G.phase === 'end') { lab = 'One moment'; dis = true; }
  n.textContent = lab; n.disabled = dis; n.classList.toggle('yours', myBack());
  $('tUndo').disabled = !canUndo() || blocked();
  { const tb = Math.round($('top').getBoundingClientRect().bottom); if (tb > 0 && tb !== lastTopB) { lastTopB = tb; $('hint').style.top = (tb + 6) + 'px'; $('logView').style.top = (tb + 6) + 'px'; } }
  $('tMeasure').classList.toggle('on', tool === 'measure'); $('tEye').classList.toggle('on', tool === 'eye');
  { const ok = G.phase === 'deploy' || (G.phase === 'move' && mine(G.active) && !blocked()); if (!ok && groupMode) { groupMode = false; clearGroup(); } $('tGroup').classList.toggle('on', groupMode); $('tGroup').disabled = !ok; $('tGroup').lastElementChild.textContent = groupMode && groupList().length ? `Group ${groupList().length}` : 'Group'; }
}
const undoSide = () => ((G.phase === 'move' && undo.length && undo[undo.length - 1].clean) || (G.phase === 'deploy' && undo.length)) ? G.models[undo[undo.length - 1].id].side : null;
const canUndo = () => isGuest() ? NETX.undo === NET.side : !!undoSide() && (!NET || undoSide() === (actor || NET.side));
function statusText(m) {
  if (m.wait) return 'Still to arrive';
  if (!m.alive) return m.escaped && G.scen === 'seize_prizes' ? 'Left with an Artefact' : m.escaped ? 'Escaped by the enemy’s table edge' : m.leftWith ? 'Left with the treasure' : 'Slain';
  const bits = [];
  if (m.prone) bits.push('Prone – choose Stand up when it activates');
  if (engaged(m)) bits.push(m.st.charged ? 'charged into combat' : 'in combat');
  if (supportingNow(m)) bits.push(`supports ${nm(supportedBy(m))} with its ${m.gear.pike ? 'pike' : 'spear'}`);
  else if (G.phase === 'move' && supportReach(m).length && m.side === G.active) bits.push('can reach a friend in combat to support');
  const Wb = m.gear.missile && MISSILES[m.gear.missile];
  if (Wb && (Wb.bow || Wb.sling) && !Wb.rapidBolt && G.phase === 'move' && m.side === G.active) bits.push(m.st.moved > S(m).mv / 2 + 1e-6 ? 'moved too far to shoot' : `may move up to ${fmt(S(m).mv / 2)} and still shoot`);
  if (m.paralysed) bits.push('Paralysed: does nothing until it recovers (a 6 in the End Phase)');
  else if (m.fx.transfix) bits.push('Transfixed');
  if (m.gob && isCav(m)) bits.push(`${m.gob.bows} Goblin${m.gob.bows === 1 ? '' : 's'} with a bow${m.gob.sh ? ' and the shield Goblin' : ''} on the Warg`);
  if (m.slowed) bits.push('Slow-acting Venom: 1 Fight and 1 Attack less');
  if (m.ablaze) bits.push('Set Ablaze – a Strength 5 hit each End Phase until it lies down');
  if (isDrummer(m)) { const o = G.props.find(p => p.id === m.drumOf); if (o && !o.gone) bits.push(drumPlaying(o) ? 'the Drum is playing' : 'the Drum is silent'); }
  if (G.sides[m.side].key === 'EE' && !G.sides[m.side].spoils && G.phase === 'move' && (G.sides[m.side].searched || []).some(i => { const p = spoilsPieces()[i]; return p && pieceGap(p, m.x, m.z, m.r) <= TOUCH_T; })) bits.push('stands by terrain that holds no treasure');
  if (stoicStand(m)) bits.push('Stoic Defence: no Move this phase');
  if (cried(m) && G.phase === 'move') bits.push('Piercing Cry: no charge this turn');
  if (justCame(m) && G.phase === 'move') bits.push('just arrived: no charge this turn');
  if (m.st.knocked) bits.push('cannot act this turn');
  if (m.st.stunned) bits.push(m.st.stunned === 2 ? 'fled: cannot Move again this turn' : 'stunned: cannot Move this turn');
  if (m.shardsHeld) bits.push('wields the shards of Narsil: +1 To Wound');
  if (m.mad) bits.push(`${madName(m)}: ${SIDE[m.mad].naam} controls him this turn${flag(m, 'shattered') ? '' : '; nobody can use his Might, Will or Fate'}`);
  if (m.traitor) bits.push('A Traitor Within: the enemy takes him for a friend, until he charges, burns supplies or Saruman is wounded');
  if (m.ringOn) bits.push('wears the One Ring: Invisible');
  if (m.axeFree) bits.push(m.st.freeMove && G.phase === 'move' ? 'the axe is free: a free Heroic Move this turn' : 'the axe is free from his skull');
  { const o = rivalOf(m); if (o) bits.push(`Rivals for Power: ${m.kills} slain, ${nm(o).split(',')[0]} ${o.kills}${rivalBehind(m) ? ' (one Duel re-roll)' : ''}`); }
  if (m.syn === G.turn) bits.push(m.synDuel === G.turn ? 'Combat Synergy used' : 'Combat Synergy: one Duel re-roll this turn');
  if (family(m).length) bits.push(`Family Ties with ${family(m).map(o => nm(o).split(' ')[0]).join(' and ')}`);
  if (m.alive && G.phase !== 'deploy' && atDeposit(m)) bits.push('at the long-term deposit: counts as 2');
  if (m.locks != null) bits.push(`Galadriel’s locks: ${m.locks} re-roll${m.locks === 1 ? '' : 's'} left`);
  { const g = (G.props || []).find(o => o.kind === 'gold' && o.carrier === m.id && !o.gone); if (g) bits.push('carries a piece of Smaug’s gold'); }
  for (const o of artsOf(m)) bits.push(`carries ${ART(o)}`);
  if (flag(m, 'smaug') && G.goldDone) bits.push(`has reclaimed ${G.sides[m.side].goldBack || 0} of 3 Gold Markers`);
  if (hoardGold(m)) bits.push(`hoards ${m.gold} gold`);
  if (flag(m, 'loot') && G.sides[m.side].trinkets) bits.push(`${G.sides[m.side].trinkets} trinket${G.sides[m.side].trinkets > 1 ? 's' : ''} looted`);
  if (m.st.called) bits.push('the Beast is called: must Charge if it can, Fearless, re-rolls failed To Wound rolls');
  if (m.throne) bits.push('has claimed the throne: a banner (6″) for Dunland models');
  if (m.fx.callous) bits.push('Callous Leadership: +1 to Duel rolls this fight');
  if (G.fx && G.fx.durburz === m.side && mGoblin(m)) bits.push('Durbûrz’s Will: +2 Move');
  if (G.chal) for (const c of G.chal) if (chalLive(c) && (c.by === m.id || c.tgt === m.id)) { const o = G.models[c.by === m.id ? c.tgt : c.by]; bits.push(c.by === m.id ? `has challenged ${nm(o)}${c.acc ? '' : ' (declined)'}` : `${c.acc ? 'accepted' : 'declined'} the challenge of ${nm(o)}`); }
  if (flag(m, 'foresight') && G.sides[m.side].foresight) bits.push(`${G.sides[m.side].foresight} Foresight point${G.sides[m.side].foresight > 1 ? 's' : ''} left`);
  if (G.phase === 'move') bits.push(m.st.moved ? `moved ${fmt(m.st.moved)}` : m.st.act === 2 ? 'done' : m.side === G.active ? 'can activate' : 'waiting');
  if (G.phase === 'shoot' && m.gear.missile) { const r = canShoot(m); bits.push(r && r !== 'not their turn' ? r : r ? '' : 'can shoot'); }
  const fx = [];
  if (m.fx.hstrike) fx.push(`Heroic Strike +${m.fx.hstrike}`); if (m.fx.hstrength) fx.push('Heroic Strength'); if (m.fx.hdefence) fx.push('Heroic Defence');
  if (flag(m, 'toArms') && G.sides[m.side].toArms === G.turn) fx.push('To Arms!: Erebor models within 3″ have +1 Strength');
  if (m.st.lore != null) fx.push(`Loremaster: +1 To Wound against ${nm(G.models[m.st.lore])}`);
  if (m.fx.hresolve) fx.push('Heroic Resolve'); if (m.fx.hchannel) fx.push('Channelling'); if (m.fx.hmarch) fx.push(m.st.drum ? 'War Drum' : 'Heroic March'); if (m.fx.haccuracy) fx.push('Heroic Accuracy');
  if (gundabadHorn(m.side) && kwHas(m, 'Gundabad')) fx.push('Horn of Gorgoroth: +2 Courage'); if (gundabadHorn(other(m.side))) fx.push('Horn of Gorgoroth: -2 Courage');
  if (kwHas(m, 'Gundabad')) for (const k of Object.keys(TOWER)) if (raisedBanner(m.side, k)) fx.push(TOWER[k][0]);
  if (m.fx.forFrodo) fx.push('For Frodo!'); if (m.fx.shieldwall && G.phase === 'fight') fx.push('Shieldwall +1 D');
  for (const p of G.powers) if (p.caster === m.id || p.target === m.id) fx.push(POWERS[p.key].naam);
  return bits.filter(Boolean).join(' · ') + (fx.length ? ` — ${fx.join(', ')}` : '');
}
const EMBLEM = {
  Gondor: '<path d="M12 3v18M12 6l-4 3M12 6l4 3M12 10l-5 3M12 10l5 3M12 14l-4 3M12 14l4 3" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  Rohan: '<path d="M5 18c2-6 5-9 9-10l3-3 1 4-2 2c1 3 0 6-2 7" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  Fellowship: '<circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.6" fill="none"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
  Isengard: '<path d="M8 20V10M11 20V6M14 20V7M17 20V10M8 13c-2-1-3 0-3 2" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  Dunland: '<path d="M4 18l8-13 8 13zM9 18l3-5 3 5" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  Eagle: '<path d="M3 10c4 0 6 2 9 5 3-3 5-5 9-5-3 3-5 6-9 9-4-3-6-6-9-9z" stroke="currentColor" stroke-width="1.6" fill="none"/>'
};
function emblemFor(m) { const k = U(m).kw; const key = ['Gondor', 'Rohan', 'Fellowship', 'Isengard', 'Dunland', 'Eagle'].find(x => k.includes(x)) || (k.includes('Bird') ? 'Dunland' : m.side === 'good' ? 'Gondor' : 'Isengard'); return `<svg class="emb" viewBox="0 0 24 24" aria-hidden="true">${EMBLEM[key]}</svg>`; }
function renderCard() {
  const m = selM(), c = $('card'); if (!m || !G) { c.hidden = true; return; } c.hidden = false;
  const u = U(m), s = S(m), tier = m.tier ? TIERS[m.tier].naam : u.hero ? 'Hero' : 'Warrior';
  const W = m.gear.missile ? MISSILES[m.gear.missile] : null;
  const gearBits = [u.gear, m.gear.shield ? 'shield' : '', m.gear.lightShield ? 'light shield' : '', m.gear.spear ? 'spear' : '', m.gear.twoH || (m.gear.hahGear && !m.gear.flail && !m.gear.hadhafang) ? 'two-handed weapon' : '', m.gear.burly ? 'Hearthguard (Burly)' : '', m.gear.banner ? 'banner' : '', m.gear.horn ? 'war horn' : '', m.gear.brand ? 'Flaming Brand' : '', m.gear.cloak ? 'Elven cloak' : '', m.gear.armour ? (m.gear.armour === 2 ? 'heavy armour' : 'extra armour') : '', m.gear.woodSpear ? 'Wood Elf spear' : '', m.gear.pike ? 'pike' : '', m.gear.lorienGuard ? 'Lórien Guard' : '', m.gear.mirror ? 'Mirror of Galadriel' : '', W ? `${W.naam} (${W.r}″, S${W.s})` : '', isCav(m) ? MOUNTS[m.mount.key].naam : ''].filter(Boolean).join(', ');
  const acts = [];
  if (canTake(m) && mine(m.mad) && !blocked()) acts.push(`<button data-act="madden" class="seal" title="${madName(m)}: you control him this turn. He may Move or Charge, also his own men.">Activate him</button>`);
  if (G.phase === 'move' && m.side === G.active && m.alive && mine(m.side) && !blocked()) {
    if (castable(m) === 'ok') acts.push(`<button data-act="cast">Cast a power</button>`);
    if (canScreech(m)) acts.push(`<button data-act="screech" title="Once per game, at the start of his Activation: an enemy within 12″ and Line of Sight is Transfixed as if Cast on a 6. It may Resist. He then Casts no power this turn.">Screech of the Nazgûl</button>`);
    if (canStopStrafe(m)) acts.push(`<button data-act="strafe" title="End its Move here, with a Strafing Attack on an enemy it flew over.">Stop here and strafe</button>`);
    if (canSing(m)) acts.push(`<button data-act="sing">Sing a song</button>`);
    if (canLore(m)) acts.push(`<button data-act="lore" title="Spend a Will point and choose an enemy within 12″ that he can see: friendly models within 6″ of him have +1 To Wound against it this turn.">Loremaster</button>`);
    if (m.prone && !canActivate(m)) acts.push(`<button data-act="stand" class="seal">Stand up</button>`);
    if (m.ablaze && !m.st.moved && (!canActivate(m) || G.cur === m.id)) acts.push(`<button data-act="smother" class="seal" title="Lie down (Prone) and give up this move to put out the flames.">Put out the flames</button>`);
    if (isDrummer(m) && !m.st.moved && !canActivate(m) && liveProps().some(o => o.id === m.drumOf && !o.carried && touchProp(m, o))) acts.push(`<button data-act="carry" aria-pressed="${!!m.st.carry}" title="Carry the Drum at half Move; it is set down behind him.">${m.st.carry ? 'Carrying the Drum' : 'Carry the Drum'}</button>`);
    for (const c of lugCharges(m)) {
      const mates = lugMates(m, c), on = m.st.lug === c.id, what = isCharge(c) ? 'Charge' : 'Scribe';
      acts.push(`<button data-act="lug:${c.id}" aria-pressed="${on && m.st.lugMate == null}" title="He carries it alone, at half Move. Then click where it must stand.">${on && m.st.lugMate == null ? `Click where the ${what} goes` : `Carry the ${what} alone`}</button>`);
      for (const o of mates) acts.push(`<button data-act="lug:${c.id}:${o.id}" class="seal" aria-pressed="${on && m.st.lugMate === o.id}" title="Both touch it: they Activate together and carry it at their full Move. Neither can Charge this turn. Then click where it must stand.">${on && m.st.lugMate === o.id ? `Click where the ${what} goes` : `Carry the ${what} with the ${esc(nm(o))}`}</button>`);
    }
    if (canWill(m)) acts.push(`<button data-act="will" title="Once per game, instead of moving: every Moria Goblin gains +2 Move this turn, and those within 6″ of him pass Courage Tests to charge a Terror model.">Durbûrz’s Will</button>`);
    if (gifted(m, 'frodo') && !m.st.light && (!canActivate(m) || G.cur === m.id)) acts.push(`<button data-act="light" title="Start his Activation: on a 3+ he counts as having cast Blinding Light. This also happens when he Moves.">Light of Eärendil</button>`);
    if (canRing(m) && !m.ringOn) acts.push(`<button data-act="ringOn" title="He becomes Invisible. At the start of each later Activation, Sauron’s Will: on a 1-2 the enemy moves him.">Put on the Ring</button>`);
    if (canRing(m) && m.ringOn && !m.st.ringStuck) acts.push(`<button data-act="ringOff" title="Needs a Courage Test.">Take off the Ring</button>`);
    if (canDragonFire(m)) acts.push(`<button data-act="dragonfire" title="Spend a Will Point, before he Moves: he causes Terror until the end of the turn.${isCav(m) ? '' : ' On foot, every enemy within 3″ that is not in combat also takes a Courage Test, or flees.'}">Do not talk to me of Dragon fire</button>`);
    if (canChangeForm(m)) acts.push(`<button data-act="form" class="seal" title="Skin-changer: the ${formName(U(m).form)} is placed in base contact; Wounds, Might, Will and Fate stay the same. He then carries on with his Activation.">Change into a ${formName(U(m).form)}</button>`);
    if (exitSpot(m)) acts.push(artsOf(m).length ? '<button data-act="exit" class="seal" title="He reaches the enemy’s table edge with this Move and leaves the battle with the Artefact: 4 Victory Points, and he is no casualty.">Carry the Artefact off the table</button>' : `<button data-act="exit" class="seal" title="He reaches the enemy’s table edge with this Move and leaves the battle: no casualty, and he counts as escaped.">Escape off the table</button>`);
    for (const o of buried(m)) acts.push(`<button data-act="uncover:${o.id}" class="seal" title="An Intelligence Test, without Might: one try for each side in a turn. This ends his Activation.">Free ${ART(o)}</button>`);
    if (acts.length < 8) for (const o of artMates(m)) acts.push(`<button data-act="passart:${o.id}" title="Once a turn. An Artefact moves only once in a turn: if it has, whoever gets it stays where he is this turn.">Pass the Artefact to the ${esc(nm(o))}</button>`);
    if (fireOK(m)) acts.push(`<button data-act="fire" class="seal" title="Once per game: while Uglúk lives, friendly models ${rangeWords()} this objective count as two (Dominant (2)).">Get a fire going</button>`);
    if (m.pass && canDismount(m)) acts.push(`<button data-act="passoff" title="The Passenger is placed in base contact. ${m.pass.uid === 'gimli' ? 'He may Activate once Legolas has finished.' : 'He can Move no further this phase.'} ${esc(nm(m).split(',')[0])} may go on.">${esc(UNITS[m.pass.uid].name.split(' ')[0])} gets down</button>`);
    if (G.phase === 'move' && G.cur === m.id) for (const o of horseOffers(m)) acts.push(`<button data-act="gethorse:${o.id}" title="Back on your horses: they change places and he rides on. This ends his Move.">Take the horse of the ${esc(nm(o))}</button>`);
    if (canDismount(m)) acts.push(`<button data-act="dismount" aria-pressed="${G.dismount === m.id}" title="The rider is placed next to his mount and carries on on foot, with his own Move less what he rode. The mount leaves the battle for good.">${G.dismount === m.id ? 'Click where he steps down' : 'Dismount'}</button>`);
    if (crewFor(m)) acts.push(`<button data-act="crew" class="seal" title="Dwarven Crew: he ends his Activation here and leaves the table as a casualty; the Chariot regains one Wound.">Join the crew of the Chariot</button>`);
    for (const p of searchable(m)) acts.push(`<button data-act="search:${p.id}" class="seal" title="Spoils of War: he ends his Activation here and looks for the treasure. If he finds it he leaves the battle with it (no casualty) and you score 2 more Victory Points.">Search ${pieceName(p)}</button>`);
    if (canStash(m)) acts.push(`<button data-act="stash" title="Before he Moves: a Stash Marker in base contact, the nearest spot to an objective. It counts as one Warrior for an objective in range. One for each Troll at a time.">That’s Mine That Is!</button>`);
    if (canEat(m)) acts.push(`<button data-act="eat" class="seal" title="Tasty Livestock within 3″: he regains a Wound, and the marker is gone.">Eat the Livestock</button>`);
    if (herbTargets(m).length) acts.push(`<button data-act="herbs" title="Once per turn: a friendly Hero of his people in base contact regains a Wound on a 4+.">Healing Herbs</button>`);
    if (spiritTargets(m).length) acts.push(`<button data-act="spirits" title="Once per turn: a friendly Hero of his people within 3″ regains a Will Point on a 4+.">Raising Spirits</button>`);
    if (coinTarget(m)) acts.push(`<button data-act="coin" title="The Master’s Coin: he ends his Activation and spends a Will Point; Braga, within 3″, regains one.">The Master’s Coin</button>`);
    if (G.cur === m.id) acts.push(`<button data-act="done">Done with this model</button>`);
    if (groupable(m)) {
      const n = groupList().length;
      if (n > 1 && group.has(m.id)) acts.push(`<button data-act="ungroup">Group of ${n} · clear</button>`);
      else acts.push(`<button data-act="formation" title="Selects every free model linked to this one by gaps of 1″ or less. Shift+click or Shift+drag also selects.">Select formation</button>`);
    }
  }
  if (m.alive && mine(m.side) && G.phase !== 'deploy' && G.phase !== 'over' && family(m).length) acts.push(`<button data-act="kin" aria-pressed="${!!m.kinFirst}" title="Family Ties: whose Might, Will and Fate he spends first. When those are gone he spends the others.">${m.kinFirst ? 'Spends his family’s points first' : 'Spends his own points first'}</button>`);
  if (canSwapMissile(m) && !blocked()) { const W2 = MISSILES[m.gear.missile2]; acts.push(`<button data-act="swapMissile" title="${esc(W2.naam)}: ${W2.r}″, S${W2.s}">Use the ${esc(W2.naam.toLowerCase())} instead</button>`); }
  if (G.phase === 'shoot' && m.side === G.active && m.alive && mine(m.side) && !blocked() && shieldShootable(m))
    acts.push(`<button data-act="shieldThrow" aria-pressed="${m.gear.missile === 'shieldthrow'}" title="Once per game: 6″, S4, re-roll the To Hit roll; a model on a 25mm base that is hit is knocked Prone.">${m.gear.missile === 'shieldthrow' ? 'Throwing the shield · use the bow' : 'Throw the shield instead'}</button>`);
  c.classList.toggle('mini', !UI.profile);
  const head = `<div class="cardhead" style="color:${SIDE[m.side].kleur}">${emblemFor(m)}<div class="ct"><h3>${esc(u.name)}</h3><p class="sub">${esc(G.sides[m.side].naam)} · ${tier}${m.general ? ' · General' : ''}${isAI(m.side) ? ' · NPC' : NET ? (m.side === NET.side ? ' · yours' : ' · opponent') : ''}</p></div>
    <div class="cbtn"><button data-ui="profile" aria-expanded="${UI.profile}">${UI.profile ? 'Hide profile' : 'Show profile'}</button><button class="x" data-ui="close" aria-label="Close and deselect">×</button></div></div>`;
  if (!UI.profile) {
    c.innerHTML = `${head}<p class="status">${isHero(m) ? `M${m.M}${m.freeM ? '+' + m.freeM : ''} W${m.W}${m.freeW ? '+' + m.freeW : ''} F${m.F} · ` : ''}W ${m.w}/${m.wMax} · ${esc(statusText(m))}</p>${acts.length ? `<div class="acts">${acts.join('')}</div>` : ''}`;
    return;
  }
  c.innerHTML = `${head}
    <table class="prof"><tr>${['Mv', 'Fv', 'Sv', 'S', 'D', 'A', 'W', 'C', 'I'].map(k => `<th>${k}</th>`).join('')}</tr>
    <tr><td>${s.mv}″</td><td>${s.f}</td><td>${s.sh}+</td><td>${s.s}</td><td>${s.d}${m.fx.shieldwall && G.phase === 'fight' ? '+1' : ''}</td><td>${s.a}</td><td>${m.w}/${m.wMax}</td><td>${s.c}+</td><td>${s.i}+</td></tr></table>
    ${isCav(m) ? `<p class="sub">Mount: ${esc(MOUNTS[m.mount.key].naam)} · D${MOUNTS[m.mount.key].d}${mountWill(m) ? ` · Will ${m.mount.W} (to Resist)` : ''}</p>` : ''}
    ${isHero(m) ? `<div class="mwf">${[['Might', m.M, m.freeM], ['Will', m.W, m.freeW], ['Fate', m.F, 0]].map(([k, v, f]) => `<span>${k} <i>${'◆'.repeat(Math.max(0, v))}${f ? '<b title="free this turn">+' + f + ' free</b>' : ''}</i></span>`).join('')}</div>${m.freeM ? '<p class="sub">Mighty Hero: one free Might point every turn, on top of his own store.</p>' : ''}` : ''}
    <p class="status">${esc(statusText(m))}</p>${acts.length ? `<div class="acts">${acts.join('')}</div>` : ''}
    <p class="sub">${esc(gearBits)}</p>
    <ul class="rules">${u.rules.map(r => { const t = RULE_TEXT[r]; return `<li class="${t && !t[1] ? 'no' : ''}"><em>${esc(r)}</em> ${t ? '– ' + esc(t[0]) : ''}</li>`; }).join('')}</ul>`;
}
$('card').addEventListener('click', async e => {
  const ub = e.target.closest('[data-ui]');
  if (ub) { if (ub.dataset.ui === 'profile') { UI.profile = !UI.profile; saveUI(); applyView(); } else { clearGroup(); select(null); } return; }
  const b = e.target.closest('[data-act]'); if (!b || busy || blocked()) return; const m = selM(); if (!m) return;
  if (isGuest()) return NET.send({ t: 'card', act: b.dataset.act, mid: m.id });
  await cardAct(b.dataset.act, m);
});
async function cardAct(act, m) {
  if (questionOpen()) return flash(ANSWER_FIRST);
  if (act === 'madden') { if (m && canTake(m) && mine(m.mad)) lend(m); return; }
  if (act === 'kin' && m && m.alive && mine(m.side)) { m.kinFirst = m.kinFirst ? 0 : 1; G.ver++; return refresh(); }
  if (act === 'swapMissile' && m && canSwapMissile(m)) { const k = m.gear.missile; m.gear.missile = m.gear.missile2; m.gear.missile2 = k; return refresh(); }
  if (act === 'shieldThrow' && m && m.alive && mine(m.side) && G.phase === 'shoot' && m.side === G.active) { aimShield(m, m.gear.missile !== 'shieldthrow'); return refresh(); }
  if (!m || !m.alive || !mine(m.side) || G.phase !== 'move' || m.side !== G.active) return;
  if (act === 'fire') await getFire(m);
  if (act === 'exit') await exitTable(m);
  if (act.startsWith('uncover:')) await uncover(m, +act.slice(8));
  if (act.startsWith('passart:')) await passArt(m, +act.slice(8));
  if (act === 'herbs' || act === 'spirits') return companyCare(m, act);
  if (act === 'stash') { await setStash(m); return refresh(); }
  if (act === 'eat') { await eatLivestock(m); return refresh(); }
  if (act === 'coin') return masterCoin(m);
  if (act === 'cast') await castMenu(m);
  if (act === 'lore') await aimLore(m);
  if (act === 'screech') aimScreech(m);
  if (act === 'strafe') await stopAndStrafe(m);
  if (act === 'sing') await songMenu(m);
  if (act === 'stand') await standUp(m);
  if (act === 'smother') await smother(m);
  if (act === 'light') { await beginActivation(m); refresh(); }
  if (act === 'ringOn') await ringPut(m);
  if (act === 'will') await durburzWill(m);
  if (act === 'ringOff') await ringOff(m);
  if (act === 'carry') { m.st.carry = m.st.carry ? 0 : 1; G.ver++; refresh(); }
  if (act.startsWith('lug:')) { aimLug(m, ...act.split(':').slice(1).map(Number)); return refresh(); }
  if (act === 'done') { if (berserkTarget(m)) return flash(`${nm(m)} ${bzWhy(m)}: he can charge an enemy, so he must.`); finishActivation(m); afterAction(); }
  if (act === 'passoff' && m.pass && canDismount(m)) { const n = passengerOff(m); setDown(n, m); undo.length = 0; log(`${nm(n)} gets down from the ${MOUNTS[m.mount.key].naam}.`, m.side); refresh(); return; }
  if (act.startsWith('gethorse:')) { const o = horseOffers(m).find(o => o.id === +act.slice(9)); if (o) { takeHorse(m, o); finishActivation(m); } refresh(); return; }
  if (act === 'dismount' && canDismount(m)) { G.dismount = G.dismount === m.id ? null : m.id; G.ver++; refresh(); if (G.dismount != null) flash(`Click on which side of the ${MOUNTS[m.mount.key].naam} ${nm(m)} steps down. Press the button again to stay mounted.`); }
  if (act === 'form') await changeForm(m);
  if (act === 'dragonfire') await dragonFire(m);
  if (act.startsWith('search:')) { if (berserkTarget(m)) return flash(`${nm(m)} ${bzWhy(m)}: he can charge an enemy, so he must.`); if (await searchTerrain(m, +act.slice(7))) afterAction(); return; }
  if (act === 'crew' && crewFor(m)) { joinCrew(m); afterAction(); }
  if (act === 'formation') selectFormation(m);
  if (act === 'ungroup') { clearGroup(); refresh(); }
}
const SWORDS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l11 11M20 4L9 15M13 17l4 4M7 21l4-4M17 13l4 4M3 17l4-4"/></svg>';
let markHover = null;
function drawFightsOverview(list) {
  clearG(fightG);
  for (const f of list) { const F = fightMembers(f), hc = !!(f.hc && f.hc.length); for (const a of F.good) for (const b of F.evil) if (touching(a, b)) { const y = Math.max(heightAt(a.x, a.z), heightAt(b.x, b.z)) + .9; fightG.add(line3([new V(a.x, y, a.z), new V(b.x, y, b.z)], hc ? 0xff6a4d : 0xffe2a0, hc ? .95 : .7)); }
    if (hc) for (const id of f.hc) { const m = G.models[id]; if (m && m.alive) fightG.add(loop3(m.x, m.z, m.r + .15, 0xff6a4d, .95)); } }
}
$('markers').addEventListener('mouseover', e => { const b = e.target.closest('.mk'); if (!b || focusF) return; const f = G.fights[+b.dataset.f]; if (f && f !== markHover) { markHover = f; drawFight(f, false); } });
$('markers').addEventListener('mouseout', e => { if (focusF || (e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.mk'))) return; markHover = null; renderMarkers(); });
function renderMarkers() {
  const open = G.phase === 'fight' && !questionOpen() && !G.hcMove && mine(G.priority) && !blocked() && !busy && !G.duel && !focusF ? G.fights.filter(f => !f.done) : [];
  // Heroic Combat fights are resolved before all others: they come first, in red, and the rest wait (dimmed) until they are done
  const isHc = f => !!(f.hc && f.hc.length), hcFirst = open.some(isHc);
  open.sort((a, b) => isHc(b) - isHc(a));
  $('markers').innerHTML = open.map((f, i) => { const F = fightMembers(f), hc = isHc(f), who = hc ? f.hc.map(id => nm(G.models[id]).split(',')[0]).join(', ') : '';
    return `<button class="mk ${hc ? 'hc' : hcFirst ? 'wait' : ''}" data-f="${f.k}" aria-label="${hc ? `Heroic Combat by ${esc(who)}: resolve this fight first` : hcFirst ? `Fight ${i + 1}: waits for the Heroic Combat` : `Resolve fight ${i + 1}`}" title="${esc(F.good.map(nm).join(', '))} against ${esc(F.evil.map(nm).join(', '))}${hc ? ` · Heroic Combat by ${esc(who)}: resolve first` : hcFirst ? ' · waits until the Heroic Combat fights are done' : ''}">${SWORDS}<b>${hc ? '!' : i + 1}</b> ${F.good.length} v ${F.evil.length}${hc ? ' · Heroic Combat: first' : ''}</button>`; }).join('');
  if (!focusF) { if (open.length && !markHover) drawFightsOverview(open); else if (!open.length) clearG(fightG); }
}
/* the light on the table: moonlight in a battle at night, otherwise that of the map (js/game/01, buildTerrain) */
let lightKey = '';
function setLight() {
  const dark = night(), key = MAP.id + dark; if (key === lightKey) return; lightKey = key;
  const L = MAP.theme.light, tint = (c, hex, k) => c.lerp(new THREE.Color(hex), dark ? k : 0);
  tint(hemi.color.set(L.hemi[0]), 0x8fa6d8, .75); hemi.intensity = L.hemi[2] * (dark ? .75 : 1);
  tint(sun.color.set(L.sun[0]), 0x9db8f0, .8); sun.intensity = L.sun[1] * (dark ? .42 : 1);
  scene.background.set(L.fog[0]); scene.fog.color.set(L.fog[0]); tint(scene.background, 0x0b1020, .85); tint(scene.fog.color, 0x0b1020, .85);
  if (dark) SCENERY.night(landDome, .05, .075, .16); else SCENERY.night(landDome, 1, 1, 1);
}
function refresh() { if (!G) return; WTSND.look(); setLight(); if (G.backPick) syncBackPick(); if (window.FigModel) G.models.forEach(m => { const o = objs[m.id]; if (o && FigModel.stale(m, o)) refigure(m); }); updateObjVis(); renderTop(); renderHint(); renderCard(); renderMarkers(); renderBadges(); updateRings(); updateSelVis(); if (aiTurn()) aiPump(); if (isHost()) netSnapSoon(); saveSoon(); }
/* floating labels above the models: state (charged, support, no shooting) and key gear */
const GEARSVG = {
  bow: '<path d="M6 3c7 3 7 15 0 18M6 3v18" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 12h13M15 9l4 3-4 3" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  thrown: '<path d="M3 21L19 5M14 4h6v6" fill="none" stroke="currentColor" stroke-width="2.2"/>',
  banner: '<path d="M6 2v20" stroke="currentColor" stroke-width="2.2"/><path d="M7 4h12l-3 4 3 4H7z" fill="currentColor"/>',
  spear: '<path d="M5 21L17 7" stroke="currentColor" stroke-width="2.2"/><path d="M15 3l6 0-1 6-5 2z" fill="currentColor"/>',
  horn: '<path d="M3 8c6 0 11 3 16 9l2-3c-4-6-10-10-18-10z" fill="currentColor"/>',
  twoH: '<path d="M12 2v15M8 17h8M12 17v5" stroke="currentColor" stroke-width="2.4" fill="none"/><path d="M12 2l2 3v10h-4V5z" fill="currentColor"/>',
  shield: '<path d="M4 3h16v9c0 4-4 7-8 9-4-2-8-5-8-9z" fill="currentColor"/>',
  ring: '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="3"/>',
  horse: '<path d="M4 17c2-6 5-8 9-8l4-4 2 2-2 4 2 6h-3l-1-4h-3l-2 4z" fill="currentColor"/>'
};
const GEARNAME = { bow: 'bow', thrown: 'throwing weapons', banner: 'banner', spear: 'spear', horn: 'war horn', shield: 'shield', twoH: 'two-handed weapon', ring: 'The One Ring', horse: 'Asfaloth (horse)' };
const narrow = () => innerWidth < 760;
const UI = { profile: !narrow(), gear: true, heroes: true, dice: !narrow(), log: !narrow(), logFold: false, hint: true, askRoll: true };
try { Object.assign(UI, JSON.parse(localStorage.getItem('wartable-view') || '{}')); } catch (e) { }
const saveUI = () => { try { localStorage.setItem('wartable-view', JSON.stringify(UI)); } catch (e) { } };
let showGear = UI.gear;
function applyView() {
  showGear = UI.gear;
  $('dice').hidden = !UI.dice; $('log').hidden = !UI.log;
  $('log').classList.toggle('folded', !!UI.logFold); $('logFold').setAttribute('aria-expanded', String(!UI.logFold));
  $('hint').classList.toggle('off', !UI.hint);
  document.querySelectorAll('[data-view]').forEach(i => { i.checked = !!UI[i.dataset.view]; });
  if (UI.dice) $('viewDot').hidden = true;
  renderBadges(); renderCard();
}
function gearKeys(m) {
  const k = [], W = m.gear.missile && MISSILES[m.gear.missile];
  if (m.gear.banner) k.push('banner');
  if (W && W.bow) k.push('bow'); else if (W && (W.thrown || W.sling)) k.push('thrown');
  if (m.gear.spear) k.push('spear');
  if (m.gear.horn) k.push('horn');
  // a Rohan model with the Shield option shows a shield badge, as Haldir's bow does (only when taken)
  if (m.gear.shield && (U(m).kw || []).includes('Rohan')) k.push('shield');
  if (m.gear.twoH) k.push('twoH');
  // the options without a model of their own: The One Ring, and the horse of Asfaloth
  if (m.gear.ring) k.push('ring');
  if (m.mount && m.mount.alive && m.mount.key === 'asfaloth') k.push('horse');
  return k;
}
function badgesOf(m) {
  const b = [];
  if (!m.alive || G.phase === 'deploy' || G.phase === 'over') return b;
  if (focusF) { const F = fightMembers(focusF); if (F.good.includes(m) || F.evil.includes(m)) b.push(['fname ' + m.side, nm(m)]); else if (F.sg.includes(m) || F.se.includes(m)) b.push(['fname sup', nm(m) + ' · support']); }
  const fightish = ['move', 'shoot', 'fight'].includes(G.phase);
  if (m.prone) b.push(['prone', 'Prone']);
  if (fightish && m.st.charged && engaged(m)) b.push(['chg', 'Charged']);
  if (fightish && supportingNow(m)) b.push(['sup', 'Support']);
  else if (G.phase === 'move' && m.side === G.active && mine(m.side) && !m.st.act && supportReach(m).length) b.push(['reach', 'Can support']);
  const W = m.gear.missile && MISSILES[m.gear.missile];
  if (W && (G.phase === 'move' || G.phase === 'shoot') && m.side === G.active) {
    if ((W.bow || W.sling) && m.st.moved > S(m).mv / 2 + 1e-6) b.push(['noshot', 'No shooting']);
    else if (m.st.jumped) b.push(['noshot', 'No shooting']);
  }
  if (m.paralysed) b.push(['tfx', 'Paralysed']);
  else if (m.fx.transfix) b.push(['tfx', 'Transfixed']);
  return b;
}
function renderBadges() {
  const box = $('badges'); if (!box || !G) return;
  if (FAST) { box.innerHTML = ''; return; }
  const html = [];
  for (const m of G.models) {
    if (!m.alive) continue;
    const st = badgesOf(m), gk = showGear && G.phase !== 'over' ? gearKeys(m) : [], hero = heroIcon(m);
    if (!st.length && !gk.length && !hero) continue;
    html.push(`<div class="bdg" data-id="${m.id}">${st.map(([c, t]) => `<span class="st ${c}">${t}</span>`).join('')}${gk.length ? `<span class="gk ${m.side}" title="${gk.map(k => GEARNAME[k]).join(', ')}">${gk.map(k => `<svg viewBox="0 0 24 24" aria-label="${GEARNAME[k]}">${GEARSVG[k]}</svg>`).join('')}</span>` : ''}${hero}</div>`);
  }
  box.innerHTML = html.join('');
}
/* a crown over every Hero (a brighter one over the General), so Heroes stand out on the table */
const CROWN = '<path d="M3 17.5h18l1.2-10.5-5.4 4.2L12 4.5l-4.8 6.7L1.8 7z" fill="currentColor"/><rect x="3" y="18.8" width="18" height="2.6" rx=".6" fill="currentColor"/>';
function heroIcon(m) {
  if (!UI.heroes || !isHero(m) || m.ringOn || G.phase === 'over') return '';
  const what = m.general ? 'General' : 'Hero';
  return `<span class="hk ${m.side}${m.general ? ' gen' : ''}" title="${what}: ${esc(nm(m))}"><svg viewBox="0 0 24 24" aria-label="${what}">${CROWN}</svg></span>`;
}
/* on a phone the whole table is only a few hundred pixels wide: the labels shrink with the models, or they would hide them. Zoomed in they have their full size */
function badgeScale(m) {
  const d = camera.position.distanceTo(tmp2.set(m.x, baseY(m), m.z)), px = innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360) * d);   // pixels per inch on the table, there
  return Math.max(.42, Math.min(1, px / 20));
}
const tmp2 = new V();
function placeBadges() {
  const box = $('badges'); if (!box || !G) return;
  const small = narrow();
  for (const el of box.children) {
    const m = G.models[+el.dataset.id]; if (!m) continue;
    tmp.set(m.x, baseY(m) + (m.prone ? .7 : m.height + .55), m.z); tmp.project(camera);
    const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05;
    el.style.display = vis ? '' : 'none';
    if (!vis) continue;
    const sx = (tmp.x + 1) / 2 * innerWidth, sy = (1 - tmp.y) / 2 * innerHeight, k = small ? badgeScale(m) : 1;
    el.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-100%)${k < 1 ? ` scale(${k.toFixed(2)})` : ''}`;
  }
}
function afterAction() { letGoMad(); clearPrev(); refresh(); }

const selG = new THREE.Group(), prevG = new THREE.Group(), measG = new THREE.Group(), backG = new THREE.Group(), backRimG = new THREE.Group(); scene.add(selG, prevG, measG, backRimG, backG);
/* the legal Back Away directions for a model that the losing player moves by hand: a gold band just outside its base,
   one 10° piece for each legal line, so no direction goes unmarked and a wide base never hides the marks */
const BACKTAP = Math.PI / 3;   // a tap up to 60° beside a legal line still picks it
function syncBackPick() {
  clearG(backG); clearG(backRimG);
  if (!G || !G.backPick || !G.models[G.backPick.id]) return;
  const m = G.models[G.backPick.id], half = Math.PI / 36, r0 = m.r + .12, r1 = m.r + .6;
  for (const c of G.backPick.all) {
    const a = Math.atan2(c.x - m.x, c.z - m.z);
    // a dark rim below the gold, so that the band stands out on grass, snow and stone alike
    backPiece(backRimG, m, a, half * 1.35, r0 - .09, r1 + .09, .06, RIMMAT); backPiece(backG, m, a, half, r0, r1, .08, BANDMAT);
  }
}
const RIMMAT = new THREE.MeshBasicMaterial({ color: 0x1c0f02, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false, transparent: true });
const BANDMAT = new THREE.MeshBasicMaterial({ color: 0xffae00, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false, transparent: true });
function backPiece(into, m, a, half, r0, r1, up, mat) {
  const v = [];
  const at = (t, r) => { const x = m.x + Math.sin(t) * r, z = m.z + Math.cos(t) * r; return [x, heightAt(x, z) + up, z]; };
  for (let i = 0; i < 4; i++) {
    const t0 = a - half + i * half / 2, t1 = t0 + half / 2;
    v.push(...at(t0, r0), ...at(t0, r1), ...at(t1, r1), ...at(t0, r0), ...at(t1, r1), ...at(t1, r0));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const piece = new THREE.Mesh(g, mat); piece.renderOrder = into === backG ? 3 : 2; into.add(piece);
}
const clearG = g => { while (g.children.length) { const c = g.children.pop(); c.traverse && c.traverse(o => { o.geometry && o.geometry.dispose(); }); } };
function loop3(cx, cz, r, color, op) { const pts = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; pts.push(new V(x, heightAt(x, z) + .07, z)); } return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: op })); }
function line3(pts, color, op = 1) { return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: op })); }
function groundLine(pts2) { const out = []; for (let i = 1; i < pts2.length; i++) { const [x0, z0] = pts2[i - 1], [x1, z1] = pts2[i]; const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .4)); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; out.push(new V(x, heightAt(x, z) + .1, z)); } } return out; }
function ghost(m, x, z, ok) { const g = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r, .1, 28), new THREE.MeshBasicMaterial({ color: ok ? 0xf3e3b5 : 0xd8432f, transparent: true, opacity: .45, depthWrite: false })); g.position.set(x, heightAt(x, z) + .06, z); return g; }
function updateRings() {
  if (!G) return;
  const ai = blocked();
  for (const m of G.models) {
    const g = objs[m.id]; if (!g) continue; const mt = g.userData.ring.material;
    let act = false;
    if (m.alive && !busy && !ai && mine(m.side)) {
      if (G.phase === 'move') act = !canActivate(m) || G.cur === m.id;
      if (G.phase === 'shoot') act = !canShoot(m);
      if (G.phase === 'deploy') act = canDeployNow(m);
      if (G.hcMove) act = G.hcMove.ids.includes(m.id);
    }
    if (m.id === sel) { mt.color.set(0xf6e6b0); mt.opacity = .95; }
    else if (group.has(m.id) && m.alive) { mt.color.set(0xf6e6b0); mt.opacity = .7; }
    else if (m.id === hov) { mt.color.set(0xffffff); mt.opacity = .5; }
    else if (act) { mt.color.set(SIDE[m.side].hex); mt.opacity = .8; }
    else if (m.prone && m.alive) { mt.color.set(0xe0a030); mt.opacity = .7; }
    else mt.opacity = 0;
  }
}
function updateSelVis() {
  clearG(selG); if (!G) return;
  scenMarks();
  arriveMarks();
  for (const t of twirls()) selG.add(line3(groundLine([[t.x1, t.z1], [t.x2, t.z2]]), 0xffc760, .9), loop3(t.x2, t.z2, .5, 0xffc760, .95));   // The Old Twirly Whirlies
  for (const p of G.powers) if (['dismay', 'blinding'].includes(p.key) && G.models[p.caster].alive) { const c = G.models[p.caster]; selG.add(loop3(c.x, c.z, 6 + c.r, p.key === 'blinding' ? 0xfff6c8 : 0x8a5bd0, .6)); }
  const m = selM(); if (!m || !m.alive || tool === 'eye' || !mine(m.side)) return;
  if (G.phase === 'move' && (!canActivate(m) || G.cur === m.id) && !m.st.moved) {
    selG.add(loop3(m.x, m.z, moveBudget(m) + m.r, 0xf3e3b5, .9));
    const Wm = m.gear.missile && MISSILES[m.gear.missile];
    if (Wm && (Wm.bow || Wm.sling) && !Wm.rapidBolt) selG.add(loop3(m.x, m.z, S(m).mv / 2 + m.r, 0x9fe08a, .95), loop3(m.x, m.z, S(m).mv / 2 + m.r + .06, 0x9fe08a, .6));
    for (const f of supportReach(m)) selG.add(loop3(f.x, f.z, f.r + .12, 0x9fe08a, .9));
    for (const e of alive(other(m.side))) if (hasCZ(e)) selG.add(loop3(e.x, e.z, e.r + 1, 0xd8432f, .5));
  }
  if (G.phase === 'fight' && G.hcMove && G.hcMove.ids.includes(m.id)) {
    // Heroic Combat (or Barge) move: the same reach circle and enemy Control Zones as in the Move Phase
    selG.add(loop3(m.x, m.z, hcMv(m) + m.r, 0xf3e3b5, .9));
    for (const e of alive(other(m.side))) if (hasCZ(e)) selG.add(loop3(e.x, e.z, e.r + 1, 0xd8432f, .5));
  }
  if (G.phase === 'shoot' && !canShoot(m)) selG.add(loop3(m.x, m.z, Math.min(MISSILES[m.gear.missile].r, night() && !darkEyes(m) && !m.engine ? NIGHT_SIGHT : 99) + m.r, SIDE[m.side].hex, .85));
  if (G.pick && G.pick.caster === m.id && G.pick.rng) selG.add(loop3(m.x, m.z, G.pick.rng + m.r, 0x9fb8ff, .9));
}
function clearPrev() { clearG(prevG); $('tip').hidden = true; }
let touchTip = false;
function tipShow(e, t, bad) {
  const p = $('tip'); p.textContent = t; p.classList.toggle('bad', !!bad); p.hidden = false;
  const up = touchTip || e.pointerType === 'touch';   // above the finger on a touch screen
  p.style.left = Math.max(8, Math.min(e.clientX + (up ? -p.offsetWidth / 2 : 16), innerWidth - p.offsetWidth - 8)) + 'px';
  p.style.top = (up ? Math.max(8, e.clientY - p.offsetHeight - 56) : Math.min(e.clientY + 16, innerHeight - p.offsetHeight - 8)) + 'px';
}

